import { z } from "zod";
import { isSafeImageSrc } from "./url";

/**
 * CSS properties a node may set, in camelCase (React/CSSOM naming). An
 * allowlist keeps stored documents portable across generators and prevents
 * arbitrary CSS from entering the pipeline.
 */
export const STYLE_PROPERTIES = [
  // Layout
  "display",
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "zIndex",
  "overflow",
  "flexDirection",
  "flexWrap",
  "justifyContent",
  "alignItems",
  "alignContent",
  "alignSelf",
  "flex",
  "flexGrow",
  "flexShrink",
  "flexBasis",
  "gap",
  "rowGap",
  "columnGap",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "gridRow",
  // Sizing
  "width",
  "minWidth",
  "maxWidth",
  "height",
  "minHeight",
  "maxHeight",
  "aspectRatio",
  "objectFit",
  // Spacing
  "margin",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  // Typography
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textAlign",
  "textDecoration",
  "textTransform",
  "whiteSpace",
  // Colour and background
  "color",
  "backgroundColor",
  "backgroundImage",
  "backgroundGradient",
  "outlineColor",
  "accentColor",
  "caretColor",
  "opacity",
  // Borders and effects
  "border",
  "borderTop",
  "borderRight",
  "borderBottom",
  "borderLeft",
  "borderWidth",
  "borderStyle",
  "borderColor",
  "borderRadius",
  "boxShadow",
  // Effects and motion
  "transform",
  "transformOrigin",
  "transition",
  "filter",
  "backdropFilter",
  "mixBlendMode",
  "cursor",
  "outline",
  "outlineOffset",
  "animation",
] as const;

export type StyleProperty = (typeof STYLE_PROPERTIES)[number];

export type StyleValue = string | number;

/** Properties whose numeric values are written without a `px` unit. */
export const UNITLESS_STYLE_PROPERTIES: ReadonlySet<StyleProperty> = new Set([
  "zIndex",
  "flex",
  "flexGrow",
  "flexShrink",
  "aspectRatio",
  "fontWeight",
  "lineHeight",
  "opacity",
]);
export type StyleMap = Partial<Record<StyleProperty, StyleValue>>;

// Characters/sequences that could break out of a declaration or load
// external resources. Values are interpolated into generated CSS, so be strict.
const UNSAFE_VALUE =
  /[;{}<>\\]|url\s*\(|expression\s*\(|javascript:|@import|\/\*/i;

/** Every "(" is closed by a later ")", so the value cannot break the CSS around it. */
export function hasBalancedParentheses(value: string): boolean {
  let depth = 0;
  for (const char of value) {
    if (char === "(") depth += 1;
    else if (char === ")") {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

export function isSafeStyleValue(value: StyleValue): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  return value.length > 0 && value.length <= 200 && !UNSAFE_VALUE.test(value);
}

/**
 * A value that is safe and also well formed enough to write into CSS. Used on
 * input and at export. Stored documents are read with isSafeStyleValue alone,
 * so one bad value cannot make the whole workspace unreadable.
 */
export function isWellFormedStyleValue(value: StyleValue): boolean {
  if (!isSafeStyleValue(value)) return false;
  return typeof value === "number" || hasBalancedParentheses(value);
}

/**
 * backgroundImage holds a plain image URL, not CSS. The generic value check
 * rejects `url(`, so the wrapping happens here, after the URL has passed the
 * image rules and cannot break out of the quotes.
 */
export function isSafeBackgroundImage(src: string): boolean {
  return isSafeImageSrc(src) && !/["'()\\]/.test(src);
}

export function backgroundImageCss(src: string): string | null {
  return isSafeBackgroundImage(src) ? `url("${src}")` : null;
}

export const styleValueSchema = z
  .union([z.string(), z.number()])
  .refine(isSafeStyleValue, "Unsafe or invalid style value.");

export const stylePropertySchema = z.enum(STYLE_PROPERTIES);

export const styleMapSchema = z.partialRecord(
  stylePropertySchema,
  styleValueSchema,
);
