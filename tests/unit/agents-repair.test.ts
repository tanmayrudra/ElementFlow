import { describe, expect, it } from "vitest";
import { describeFindings, scanSource } from "@/services/agents/guardrails";
import { feedbackFromChecks, runRepairLoop, type Builder, type Verifier } from "@/services/agents/repair";
import type { ChecksReport } from "@/services/agents/checks";

function scripted(results: boolean[]): Verifier {
  let call = 0;
  return async () => {
    const pass = results[call] ?? false;
    call += 1;
    return { pass, feedback: pass ? "" : `failure ${call}` };
  };
}

const cheapBuilder: Builder = async () => ({ tokensUsed: 100 });

describe("runRepairLoop", () => {
  it("passes on the first attempt when checks are green", async () => {
    const outcome = await runRepairLoop({
      maxAttempts: 3,
      tokenBudget: 10_000,
      build: cheapBuilder,
      verify: scripted([true]),
    });
    expect(outcome).toEqual({ status: "passed", attempts: 1, tokensUsed: 100 });
  });

  it("feeds the failure back and passes on a repair attempt", async () => {
    const feedbackSeen: Array<string | null> = [];
    const build: Builder = async (feedback) => {
      feedbackSeen.push(feedback);
      return { tokensUsed: 100 };
    };
    const outcome = await runRepairLoop({
      maxAttempts: 3,
      tokenBudget: 10_000,
      build,
      verify: scripted([false, true]),
    });
    expect(outcome.status).toBe("passed");
    expect(outcome.attempts).toBe(2);
    expect(feedbackSeen).toEqual([null, "failure 1"]);
  });

  it("escalates after the attempt limit", async () => {
    const outcome = await runRepairLoop({
      maxAttempts: 3,
      tokenBudget: 10_000,
      build: cheapBuilder,
      verify: scripted([false, false, false]),
    });
    expect(outcome).toMatchObject({
      status: "escalated",
      attempts: 3,
      reason: "checks still failing after 3 attempt(s)",
      lastFeedback: "failure 3",
    });
  });

  it("escalates as soon as the token budget is exceeded", async () => {
    const outcome = await runRepairLoop({
      maxAttempts: 3,
      tokenBudget: 150,
      build: cheapBuilder,
      verify: scripted([false, true]),
    });
    expect(outcome).toMatchObject({ status: "escalated", attempts: 2, tokensUsed: 200 });
    expect(outcome.status === "escalated" && outcome.reason).toContain("token budget exceeded");
  });

  it("rejects an attempt limit above the doc's cap of 3", async () => {
    await expect(
      runRepairLoop({ maxAttempts: 4, tokenBudget: 1, build: cheapBuilder, verify: scripted([true]) }),
    ).rejects.toThrow(RangeError);
  });

  it("rejects a zero or negative attempt limit", async () => {
    await expect(
      runRepairLoop({ maxAttempts: 0, tokenBudget: 1, build: cheapBuilder, verify: scripted([true]) }),
    ).rejects.toThrow(RangeError);
  });

  it("rejects a non-positive token budget", async () => {
    await expect(
      runRepairLoop({ maxAttempts: 1, tokenBudget: 0, build: cheapBuilder, verify: scripted([true]) }),
    ).rejects.toThrow(RangeError);
  });
});

describe("feedbackFromChecks", () => {
  it("returns only the failed checks with their output tails", () => {
    const report: ChecksReport = {
      pass: false,
      results: [
        { name: "typecheck", ok: true, tail: "" },
        { name: "lint", ok: false, tail: "error: unused variable" },
      ],
    };
    const verdict = feedbackFromChecks(report);
    expect(verdict.pass).toBe(false);
    expect(verdict.feedback).toBe("[lint]\nerror: unused variable");
  });

  it("reports a pass with empty feedback", () => {
    expect(feedbackFromChecks({ pass: true, results: [] })).toEqual({ pass: true, feedback: "" });
  });
});

describe("scanSource", () => {
  it("flags eval, new Function, raw HTML and string timers with line numbers", () => {
    const source = [
      "const a = 1;",
      "const b = eval(userInput);",
      "const c = new Function('return 1');",
      "el.innerHTML = html;",
      "<div dangerouslySetInnerHTML={{ __html: x }} />",
      "setTimeout('doThing()', 10);",
    ].join("\n");
    const findings = scanSource("src/x.tsx", source);
    expect(findings.map((f) => [f.line, f.rule])).toEqual([
      [2, "eval"],
      [3, "new-function"],
      [4, "raw-html"],
      [5, "raw-html"],
      [6, "string-timer"],
    ]);
  });

  it("does not flag safe comparisons or function timers", () => {
    const source = ["el.innerHTML == other;", "setTimeout(() => run(), 10);", "const retrieval = 1;"].join("\n");
    expect(scanSource("src/y.ts", source)).toEqual([]);
  });

  it("formats findings for the next builder attempt", () => {
    const text = describeFindings(scanSource("src/z.ts", "eval(x);"));
    expect(text).toBe("src/z.ts:1 [eval] eval(x);");
  });
});
