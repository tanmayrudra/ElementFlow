import { z } from "zod";
import { AGENT_ROLES, AGENT_ROSTER, type AgentRole } from "./roster";

/*
 * The handoff envelope every agent receives and returns (docs/MULTI_MODEL_AGENTS.md,
 * section 4). The schema checks the shape; `checkEnvelope` checks the rules a
 * shape cannot express: scope, file limits, and who may write.
 */

const taskIdPattern = /^[A-Z]+-\d+$/;

/** Paths an agent may never change, whatever its task says. */
const FORBIDDEN_PREFIXES = [".env", ".data/", ".git/", "node_modules/"];

export const envelopeSchema = z.strictObject({
  taskId: z.string().regex(taskIdPattern, "taskId must look like FE-102"),
  role: z.enum(AGENT_ROLES),
  goal: z.string().min(1).max(500),
  inputs: z.strictObject({
    files: z.array(z.string().min(1)).min(1).max(50),
    acceptance: z.array(z.string().min(1)).min(1).max(20),
  }),
  constraints: z.strictObject({
    maxFilesChanged: z.number().int().min(1).max(20),
    maxAttempts: z.number().int().min(1).max(3),
    tokenBudget: z.number().int().positive(),
  }),
  output: z
    .strictObject({
      status: z.enum(["ready_for_checks", "blocked"]),
      changedFiles: z.array(z.string()),
      summary: z.string(),
      openQuestions: z.array(z.string()),
    })
    .optional(),
});

export type Envelope = z.infer<typeof envelopeSchema>;

export type EnvelopeCheck =
  | { ok: true; envelope: Envelope }
  | { ok: false; problems: string[] };

export interface CheckOptions {
  /** Files the orchestrator approved beyond `inputs.files`. */
  approvedFiles?: readonly string[];
  /** Require the agent's `output` block (set when checking a returned envelope). */
  requireOutput?: boolean;
}

/** True when a path is relative, stays inside the repo, and avoids protected folders. */
export function isAllowedPath(path: string): boolean {
  if (path.startsWith("/") || path.startsWith("\\") || /^[A-Za-z]:/.test(path)) return false;
  if (path.split(/[\\/]/).includes("..")) return false;
  const normalised = path.replace(/\\/g, "/");
  return !FORBIDDEN_PREFIXES.some((prefix) => normalised.startsWith(prefix));
}

export function checkEnvelope(value: unknown, options: CheckOptions = {}): EnvelopeCheck {
  const parsed = envelopeSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((issue) => `${issue.path.join(".") || "envelope"}: ${issue.message}`),
    };
  }

  const envelope = parsed.data;
  const problems: string[] = [];
  const { role, inputs, constraints, output } = envelope;

  if (options.requireOutput && !output) {
    problems.push("output: the agent must return an output block");
  }

  if (output) {
    const writes = output.changedFiles.length > 0;

    if (writes && !AGENT_ROSTER[role as AgentRole].canWriteFiles) {
      problems.push(`role ${role} is read-only but changed ${output.changedFiles.length} file(s)`);
    }

    if (output.status === "blocked" && output.openQuestions.length === 0) {
      problems.push("status blocked requires at least one open question");
    }

    if (output.changedFiles.length > constraints.maxFilesChanged) {
      problems.push(
        `changed ${output.changedFiles.length} files, limit is ${constraints.maxFilesChanged}`,
      );
    }

    const allowed = new Set([...inputs.files, ...(options.approvedFiles ?? [])]);
    for (const file of output.changedFiles) {
      if (!isAllowedPath(file)) {
        problems.push(`${file}: path is outside the allowed workspace`);
      } else if (!allowed.has(file)) {
        problems.push(`${file}: not in the task's file scope and not approved by the orchestrator`);
      }
    }
  }

  return problems.length === 0 ? { ok: true, envelope } : { ok: false, problems };
}
