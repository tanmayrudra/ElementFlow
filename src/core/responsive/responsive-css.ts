import { OVERRIDE_BREAKPOINTS } from "../schema/breakpoint";
import type { ComponentDocument } from "../schema/component.schema";
import type { ComponentNode } from "../schema/node.schema";
import {
  UNITLESS_STYLE_PROPERTIES,
  backgroundImageCss,
  isWellFormedStyleValue,
  type StyleMap,
  type StyleProperty,
  type StyleValue,
} from "../schema/style-properties";
import { resolveTokenReferences } from "../renderer/style-resolver";
import { animationNamesIn, keyframesCss } from "../schema/motion";
import { customDeclarationsCss, parseCustomCss } from "../schema/custom-css";
import { gradientCss } from "../schema/gradient";

/**
 * Deterministic class name for a node. Node ids are restricted to
 * `[A-Za-z0-9_-]`, so the result is always a valid CSS identifier.
 */
export function nodeClassName(nodeId: string): string {
  return `cf-${nodeId}`;
}

const kebab = (property: string) =>
  property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function toDeclarations(
  styles: StyleMap | undefined,
  document: ComponentDocument,
): string[] {
  const out: string[] = [];
  // A valid gradient replaces the background image (both use background-image).
  const gradient = styles?.backgroundGradient
    ? gradientCss(String(styles.backgroundGradient))
    : null;
  for (const [property, raw] of Object.entries(styles ?? {}) as [
    StyleProperty,
    StyleValue,
  ][]) {
    const value = resolveTokenReferences(raw, document.tokens);
    // Defence in depth: values were validated on input, but token values and
    // hand-built documents also end up in generated CSS.
    if (!isWellFormedStyleValue(value)) continue;
    if (property === "backgroundGradient") {
      if (gradient) out.push(`background-image: ${gradient};`);
      continue;
    }
    if (property === "backgroundImage") {
      if (gradient) continue;
      const image = backgroundImageCss(String(value));
      if (image) out.push(`${kebab(property)}: ${image};`);
      continue;
    }
    const text =
      typeof value === "number" && !UNITLESS_STYLE_PROPERTIES.has(property)
        ? value === 0
          ? "0"
          : `${value}px`
        : String(value);
    out.push(`${kebab(property)}: ${text};`);
  }
  return out;
}

function collect(root: ComponentNode): ComponentNode[] {
  const nodes: ComponentNode[] = [];
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    nodes.push(node);
    for (let i = node.children.length - 1; i >= 0; i--) {
      stack.push(node.children[i]);
    }
  }
  return nodes;
}

function rule(selector: string, declarations: string[], indent: string) {
  const inner = declarations.map((d) => `${indent}  ${d}`).join("\n");
  return `${indent}${selector} {\n${inner}\n${indent}}`;
}

/**
 * Responsive CSS for a document: base (desktop) rules first, then one
 * `max-width` media query per override breakpoint, widest first so narrower
 * queries win the cascade. The widths come from the document's breakpoints.
 *
 * This is the single source of truth for responsive output; the preview
 * renderer applies the same cascade through `mergeResponsiveStyles`.
 */
export function generateResponsiveCss(document: ComponentDocument): string {
  const nodes = collect(document.root);
  const blocks: string[] = [];

  const base = nodes.flatMap((node) => {
    const parsed = parseCustomCss(node.styles.custom ?? "");
    const custom = parsed.ok ? customDeclarationsCss(parsed.declarations) : [];
    const declarations = [...toDeclarations(node.styles.base, document), ...custom];
    return declarations.length > 0
      ? [rule(`.${nodeClassName(node.id)}`, declarations, "")]
      : [];
  });
  blocks.push(...base);

  for (const breakpoint of OVERRIDE_BREAKPOINTS) {
    const rules = nodes.flatMap((node) => {
      const declarations = toDeclarations(
        node.styles.responsive?.[breakpoint],
        document,
      );
      return declarations.length > 0
        ? [rule(`.${nodeClassName(node.id)}`, declarations, "  ")]
        : [];
    });
    if (rules.length === 0) continue;
    const width = document.breakpoints[breakpoint];
    blocks.push(`@media (max-width: ${width}px) {\n${rules.join("\n")}\n}`);
  }

  // Keyframes for the animation presets this document uses.
  const usedAnimations = new Set<string>();
  for (const node of nodes) {
    const layers = [node.styles.base, ...Object.values(node.styles.responsive ?? {})];
    for (const layer of layers) {
      const value = layer?.animation;
      if (typeof value === "string") {
        for (const name of animationNamesIn(value)) usedAnimations.add(name);
      }
    }
  }
  const keyframes = keyframesCss(usedAnimations);
  if (keyframes) blocks.unshift(keyframes);

  return blocks.join("\n\n") + (blocks.length > 0 ? "\n" : "");
}
