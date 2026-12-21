import { describe, expect, it } from "vitest";
import { checkEnvelope, isAllowedPath } from "@/services/agents/envelope";
import { runChecks, type CommandRunner } from "@/services/agents/checks";
import { AGENT_ROLES, AGENT_ROSTER } from "@/services/agents/roster";

function task(overrides: Record<string, unknown> = {}) {
  return {
    taskId: "BE-101",
    role: "backend-builder",
    goal: "Add a GET /api/health/details route with a Zod-checked query",
    inputs: {
      files: ["src/app/api/health/details/route.ts", "tests/unit/health-details.test.ts"],
      acceptance: ["Unknown query keys return 400", "Valid request returns 200"],
    },
    constraints: { maxFilesChanged: 3, maxAttempts: 3, tokenBudget: 60_000 },
    ...overrides,
  };
}

function returned(output: Record<string, unknown>, overrides: Record<string, unknown> = {}) {
  return task({
    output: { status: "ready_for_checks", changedFiles: [], summary: "", openQuestions: [], ...output },
    ...overrides,
  });
}

describe("agent roster", () => {
  it("assigns a model to every role", () => {
    for (const role of AGENT_ROLES) {
      expect(AGENT_ROSTER[role].model).toMatch(/^claude-(opus|sonnet|haiku)-5-5$/);
    }
  });

  it("keeps reviewers and triage read-only", () => {
    expect(AGENT_ROSTER.reviewer.canWriteFiles).toBe(false);
    expect(AGENT_ROSTER.triage.canWriteFiles).toBe(false);
  });
});

describe("envelope shape", () => {
  it("accepts a well-formed task", () => {
    expect(checkEnvelope(task()).ok).toBe(true);
  });

  it("rejects an unknown role", () => {
    const result = checkEnvelope(task({ role: "deployer" }));
    expect(result.ok).toBe(false);
  });

  it("rejects a malformed task id", () => {
    const result = checkEnvelope(task({ taskId: "be101" }));
    expect(result.ok).toBe(false);
  });

  it("rejects an attempt limit above the doc's cap of 3", () => {
    const result = checkEnvelope(task({ constraints: { maxFilesChanged: 3, maxAttempts: 4, tokenBudget: 1000 } }));
    expect(result.ok).toBe(false);
  });

  it("rejects unexpected keys", () => {
    expect(checkEnvelope(task({ extra: true })).ok).toBe(false);
  });

  it("requires an output block when asked", () => {
    const result = checkEnvelope(task(), { requireOutput: true });
    expect(result.ok).toBe(false);
  });
});

describe("envelope rules", () => {
  it("accepts changes inside the file scope", () => {
    const result = checkEnvelope(
      returned({ changedFiles: ["src/app/api/health/details/route.ts"] }),
      { requireOutput: true },
    );
    expect(result.ok).toBe(true);
  });

  it("rejects a blocked result without open questions", () => {
    const result = checkEnvelope(returned({ status: "blocked", openQuestions: [] }));
    expect(result.ok).toBe(false);
  });

  it("accepts a blocked result that asks a question", () => {
    const result = checkEnvelope(
      returned({ status: "blocked", openQuestions: ["Should the route require sign-in?"] }),
    );
    expect(result.ok).toBe(true);
  });

  it("rejects a file outside the task's scope", () => {
    const result = checkEnvelope(returned({ changedFiles: ["src/core/schema/node-types.ts"] }));
    expect(result.ok).toBe(false);
  });

  it("accepts an out-of-scope file the orchestrator approved", () => {
    const result = checkEnvelope(
      returned({ changedFiles: ["src/core/schema/node-types.ts"] }),
      { approvedFiles: ["src/core/schema/node-types.ts"] },
    );
    expect(result.ok).toBe(true);
  });

  it("rejects more changed files than the constraint allows", () => {
    const result = checkEnvelope(
      returned(
        { changedFiles: ["src/a.ts", "src/b.ts", "src/c.ts", "src/d.ts"] },
        { inputs: { files: ["src/a.ts", "src/b.ts", "src/c.ts", "src/d.ts"], acceptance: ["x"] } },
      ),
    );
    expect(result.ok).toBe(false);
  });

  it("rejects writes from a read-only role", () => {
    const result = checkEnvelope(
      returned({ changedFiles: ["src/app/api/health/details/route.ts"] }, { role: "reviewer" }),
    );
    expect(result.ok).toBe(false);
  });

  it("rejects paths that escape the repo or touch secrets", () => {
    const paths = ["../outside.ts", ".env.local", ".data/users.json", "C:/Windows/system.ini", "/etc/passwd"];
    for (const path of paths) {
      expect(isAllowedPath(path)).toBe(false);
    }
  });
});

describe("runChecks", () => {
  const checks = [
    { name: "typecheck", command: "tsc", timeoutMs: 1000 },
    { name: "lint", command: "lint", timeoutMs: 1000 },
    { name: "unit-tests", command: "vitest", timeoutMs: 1000 },
  ];

  it("passes when every command succeeds", async () => {
    const run: CommandRunner = async () => ({ ok: true, output: "done" });
    const report = await runChecks(checks, run);
    expect(report.pass).toBe(true);
    expect(report.results).toHaveLength(3);
  });

  it("stops at the first failure and keeps its output tail", async () => {
    const seen: string[] = [];
    const run: CommandRunner = async (command) => {
      seen.push(command);
      return command === "lint" ? { ok: false, output: "error: unused variable" } : { ok: true, output: "" };
    };
    const report = await runChecks(checks, run);
    expect(report.pass).toBe(false);
    expect(seen).toEqual(["tsc", "lint"]);
    expect(report.results.at(-1)).toMatchObject({ name: "lint", ok: false, tail: "error: unused variable" });
  });
});
