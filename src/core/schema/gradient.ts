/**
 * Background gradients are stored as a structured value, never free text, so
 * only these exact forms reach the CSS: a linear gradient with an optional
 * angle, or a radial gradient, between two 6-digit hex colours.
 */
export type GradientKind = "linear" | "radial";

export interface GradientParts {
  kind: GradientKind;
  /** Degrees, 0–360. Used by linear gradients only. */
  angle: number;
  from: string;
  to: string;
}

const GRADIENT_PATTERN =
  /^(linear|radial)-gradient\((?:(\d{1,3})deg, )?(#[0-9a-fA-F]{6}), (#[0-9a-fA-F]{6})\)$/;

export function buildGradient(parts: GradientParts): string {
  const angle = Math.min(360, Math.max(0, Math.round(parts.angle)));
  const head =
    parts.kind === "linear" ? `linear-gradient(${angle}deg, ` : "radial-gradient(";
  return `${head}${parts.from.toLowerCase()}, ${parts.to.toLowerCase()})`;
}

export function parseGradient(value: string): GradientParts | null {
  const match = GRADIENT_PATTERN.exec(value.trim());
  if (!match) return null;
  const angle = match[2] === undefined ? 0 : Number(match[2]);
  if (angle > 360) return null;
  return {
    kind: match[1] as GradientKind,
    angle,
    from: match[3].toLowerCase(),
    to: match[4].toLowerCase(),
  };
}

/** The gradient as CSS, or null when the stored value is not one of the allowed forms. */
export function gradientCss(value: string): string | null {
  return parseGradient(value) ? value.trim() : null;
}
