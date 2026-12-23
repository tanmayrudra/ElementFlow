import { isSafeStyleValue } from "./style-properties";

/**
 * Custom CSS is a list of `property: value;` declarations the user writes for
 * one element. Property names must be plain CSS names. Values go through the
 * same checks as every other style value, which reject url(), braces,
 * comments, `;` and script or import tricks. Nothing else (selectors, at-rules,
 * pseudo states) is accepted, so the text cannot reach other elements.
 */
export const CUSTOM_CSS_MAX_LENGTH = 1000;

export interface CustomDeclaration {
  property: string;
  value: string;
}

export type CustomCssParse =
  | { ok: true; declarations: CustomDeclaration[] }
  | { ok: false; error: string };

const PROPERTY_NAME = /^[a-z][a-z-]*$/;

export function parseCustomCss(text: string): CustomCssParse {
  if (text.length > CUSTOM_CSS_MAX_LENGTH) {
    return {
      ok: false,
      error: `Custom CSS is limited to ${CUSTOM_CSS_MAX_LENGTH} characters.`,
    };
  }
  const declarations: CustomDeclaration[] = [];
  for (const raw of text.split(";")) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const colon = chunk.indexOf(":");
    if (colon < 0) {
      return { ok: false, error: `"${chunk}" needs a colon, like color: red;` };
    }
    const property = chunk.slice(0, colon).trim().toLowerCase();
    const value = chunk.slice(colon + 1).trim();
    if (!PROPERTY_NAME.test(property)) {
      return { ok: false, error: `"${property}" is not a valid CSS property name.` };
    }
    if (!value || !isSafeStyleValue(value)) {
      return {
        ok: false,
        error: `Invalid value for ${property}. Values cannot contain url(), braces, comments or extra semicolons.`,
      };
    }
    declarations.push({ property, value });
  }
  return { ok: true, declarations };
}

/** Declarations as CSS text, for the exported stylesheet. */
export function customDeclarationsCss(declarations: CustomDeclaration[]): string[] {
  return declarations.map((d) => `${d.property}: ${d.value};`);
}

/** Declarations as React inline-style keys (camelCase), for the canvas. */
export function customDeclarationsStyle(
  declarations: CustomDeclaration[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const { property, value } of declarations) {
    const key = property.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    out[key] = value;
  }
  return out;
}
