/*
 * Static guardrail for agent output (docs/MULTI_MODEL_AGENTS.md, section 7:
 * "Unsafe code in output"). It flags patterns a reviewer must look at before a
 * change moves on. It is deliberately simple: a line-based scan that finds
 * candidates, not a proof of safety.
 */

export interface UnsafeFinding {
  file: string;
  line: number;
  rule: string;
  text: string;
}

const RULES: ReadonlyArray<{ rule: string; pattern: RegExp }> = [
  { rule: "eval", pattern: /\beval\s*\(/ },
  { rule: "new-function", pattern: /\bnew\s+Function\s*\(/ },
  { rule: "raw-html", pattern: /dangerouslySetInnerHTML|\.innerHTML\s*=(?!=)/ },
  { rule: "string-timer", pattern: /\bset(?:Timeout|Interval)\s*\(\s*["'`]/ },
];

/** Scans one file's source and returns every line that matches a rule. */
export function scanSource(file: string, source: string): UnsafeFinding[] {
  const findings: UnsafeFinding[] = [];
  source.split(/\r?\n/).forEach((text, index) => {
    for (const { rule, pattern } of RULES) {
      if (pattern.test(text)) {
        findings.push({ file, line: index + 1, rule, text: text.trim() });
      }
    }
  });
  return findings;
}

/** Formats findings as short text a builder can act on in the next attempt. */
export function describeFindings(findings: readonly UnsafeFinding[]): string {
  return findings
    .map((finding) => `${finding.file}:${finding.line} [${finding.rule}] ${finding.text}`)
    .join("\n");
}
