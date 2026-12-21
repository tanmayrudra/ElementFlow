import { exec } from "node:child_process";

/*
 * Deterministic checks (docs/MULTI_MODEL_AGENTS.md, section 5, stage 4). These
 * run without a model. A change only goes to review when every check passes.
 */

export interface CheckCommand {
  name: string;
  command: string;
  timeoutMs: number;
}

export interface CheckResult {
  name: string;
  ok: boolean;
  /** Last lines of output, kept short so a repair prompt stays small. */
  tail: string;
}

export interface ChecksReport {
  pass: boolean;
  results: CheckResult[];
}

export const DEFAULT_CHECKS: readonly CheckCommand[] = [
  { name: "typecheck", command: "npx tsc --noEmit", timeoutMs: 300_000 },
  { name: "lint", command: "pnpm lint", timeoutMs: 300_000 },
  { name: "unit-tests", command: "npx vitest run", timeoutMs: 600_000 },
];

export type CommandRunner = (
  command: string,
  timeoutMs: number,
) => Promise<{ ok: boolean; output: string }>;

const TAIL_LINES = 30;

export function tailOf(output: string): string {
  return output.trim().split(/\r?\n/).slice(-TAIL_LINES).join("\n");
}

/** Runs the commands in order and stops at the first failure. */
export async function runChecks(
  checks: readonly CheckCommand[] = DEFAULT_CHECKS,
  run: CommandRunner = runShell,
): Promise<ChecksReport> {
  const results: CheckResult[] = [];
  for (const check of checks) {
    const outcome = await run(check.command, check.timeoutMs);
    results.push({ name: check.name, ok: outcome.ok, tail: tailOf(outcome.output) });
    if (!outcome.ok) return { pass: false, results };
  }
  return { pass: true, results };
}

/** Default runner: a shell command in the repo root, with a timeout. */
export const runShell: CommandRunner = (command, timeoutMs) =>
  new Promise((resolve) => {
    exec(command, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ ok: !error, output: `${stdout}\n${stderr}` });
    });
  });
