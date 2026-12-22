/**
 * Built-in animation presets. An `animation` style value names one of these
 * (for example "spin 1s linear infinite"); the matching @keyframes are emitted
 * with the generated CSS and in the editor canvas. Only these fixed keyframes
 * exist, so no author-written CSS can enter the output through animations.
 */
export const ANIMATION_KEYFRAMES: Record<string, string> = {
  "fade-in": "from { opacity: 0; } to { opacity: 1; }",
  "slide-up":
    "from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; }",
  "zoom-in":
    "from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: none; }",
  spin: "from { transform: rotate(0deg); } to { transform: rotate(360deg); }",
  pulse: "0%, 100% { opacity: 1; } 50% { opacity: 0.5; }",
  bounce:
    "0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); }",
};

/** Keyframe names used by an `animation` value. */
export function animationNamesIn(value: string): string[] {
  return Object.keys(ANIMATION_KEYFRAMES).filter((name) =>
    new RegExp(`(^|[\\s,])${name}(?=[\\s,]|$)`).test(value),
  );
}

/** @keyframes blocks for the given preset names (all presets when omitted). */
export function keyframesCss(names?: Iterable<string>): string {
  const list = names ? [...new Set(names)] : Object.keys(ANIMATION_KEYFRAMES);
  return list
    .filter((name) => name in ANIMATION_KEYFRAMES)
    .map((name) => `@keyframes ${name} { ${ANIMATION_KEYFRAMES[name]} }`)
    .join("\n");
}
