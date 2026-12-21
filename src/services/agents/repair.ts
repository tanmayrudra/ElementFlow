import type { ChecksReport } from "./checks";

/*
 * The bounded repair loop (docs/MULTI_MODEL_AGENTS.md, principle 4 and section 7).
 * A builder writes files, the deterministic checks run, and failures go back to
 * the builder as feedback. The loop stops after `maxAttempts` or when the token
 * budget is spent, and then hands the task to a person. No model is called here:
 * the builder is injected, so this logic is testable without an API key.
 */

/** Hard cap from the doc: three attempts, then escalate. */
export const MAX_REPAIR_ATTEMPTS = 3;

export interface BuildResult {
  /** Tokens the builder spent on this attempt. */
  tokensUsed: number;
}

export interface VerifyResult {
  pass: boolean;
  /** Short text the builder reads on the next attempt. Empty when `pass` is true. */
  feedback: string;
}

export type Builder = (feedback: string | null, attempt: number) => Promise<BuildResult>;
export type Verifier = () => Promise<VerifyResult>;

export interface RepairOptions {
  maxAttempts: number;
  tokenBudget: number;
  build: Builder;
  verify: Verifier;
}

export type RepairOutcome =
  | { status: "passed"; attempts: number; tokensUsed: number }
  | { status: "escalated"; attempts: number; tokensUsed: number; reason: string; lastFeedback: string };

export async function runRepairLoop(options: RepairOptions): Promise<RepairOutcome> {
  const { maxAttempts, tokenBudget, build, verify } = options;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > MAX_REPAIR_ATTEMPTS) {
    throw new RangeError(`maxAttempts must be between 1 and ${MAX_REPAIR_ATTEMPTS}`);
  }
  if (!Number.isFinite(tokenBudget) || tokenBudget <= 0) {
    throw new RangeError("tokenBudget must be a positive number");
  }

  let feedback: string | null = null;
  let tokensUsed = 0;
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts += 1;
    const built = await build(feedback, attempts);
    tokensUsed += built.tokensUsed;

    if (tokensUsed > tokenBudget) {
      return {
        status: "escalated",
        attempts,
        tokensUsed,
        reason: `token budget exceeded (${tokensUsed} > ${tokenBudget})`,
        lastFeedback: feedback ?? "",
      };
    }

    const verdict = await verify();
    if (verdict.pass) return { status: "passed", attempts, tokensUsed };
    feedback = verdict.feedback;
  }

  return {
    status: "escalated",
    attempts,
    tokensUsed,
    reason: `checks still failing after ${attempts} attempt(s)`,
    lastFeedback: feedback ?? "",
  };
}

/** Turns a failed checks report into the short feedback a builder needs. */
export function feedbackFromChecks(report: ChecksReport): VerifyResult {
  if (report.pass) return { pass: true, feedback: "" };
  const failed = report.results.filter((result) => !result.ok);
  const text = failed.map((result) => `[${result.name}]\n${result.tail}`).join("\n\n");
  return { pass: false, feedback: text };
}
