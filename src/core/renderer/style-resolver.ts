import { gradientCss } from "../schema/gradient";
import { customDeclarationsStyle, parseCustomCss } from "../schema/custom-css";
import type { CSSProperties } from "react";
import { mergeResponsiveStyles } from "../responsive/responsive-styles";
import type { Breakpoint } from "../schema/breakpoint";
import type { ComponentNode } from "../schema/node.schema";
import {
  backgroundImageCss,
  type StyleValue,
} from "../schema/style-properties";
import {
  TOKEN_REFERENCE,
  isTokenGroup,
  type DesignTokens,
} from "../schema/tokens.schema";

/** Replace `token(group.name)` references with the token's value. */
export function resolveTokenReferences(
  value: StyleValue,
  tokens: DesignTokens,
): StyleValue {
  if (typeof value !== "string") return value;
  return value.replace(
    TOKEN_REFERENCE,
    (match, group: string, name: string) => {
      if (!isTokenGroup(group)) return match;
      const table = tokens[group];
      return Object.hasOwn(table, name) ? table[name] : match;
    },
  );
}

/**
 * Resolve a node's effective styles for `breakpoint`:
 * base styles → active-breakpoint overrides → design-token references.
 * The result feeds the preview renderer (and, later, the code generators).
 */
export function resolveNodeStyle(
  node: ComponentNode,
  breakpoint: Breakpoint,
  tokens: DesignTokens,
): CSSProperties {
  const merged = mergeResponsiveStyles(node.styles, breakpoint);
  const resolved: Record<string, StyleValue> = {};
  // A valid gradient replaces the background image (both use background-image).
  const gradient = merged.backgroundGradient
    ? gradientCss(String(merged.backgroundGradient))
    : null;
  for (const [property, value] of Object.entries(merged)) {
    const resolvedValue = resolveTokenReferences(value, tokens);
    if (property === "backgroundGradient") continue;
    if (property === "backgroundImage") {
      if (gradient) continue;
      const image = backgroundImageCss(String(resolvedValue));
      if (image) resolved[property] = image;
      continue;
    }
    resolved[property] = resolvedValue;
  }
  if (gradient) resolved.backgroundImage = gradient;
  // Custom CSS is applied last, so the user's own declarations win on the canvas.
  const custom = parseCustomCss(node.styles.custom ?? "");
  if (custom.ok) Object.assign(resolved, customDeclarationsStyle(custom.declarations));
  // Property names are allowlisted camelCase CSS properties (see
  // style-properties.ts) and values are validated, so this is a safe widening.
  return resolved as CSSProperties;
}
