import { describe, expect, it } from "vitest";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";
import { generateResponsiveCss } from "@/core/responsive/responsive-css";
import { animationNamesIn, keyframesCss } from "@/core/schema/motion";
import { STYLE_SECTIONS, type StyleFieldConfig } from "@/features/visual-editor/inspector/style-fields";

const motion = STYLE_SECTIONS.find((s) => s.id === "motion")!;
const field = (property: string): StyleFieldConfig =>
  motion.fields.find((f) => f.property === property)!;

describe("animation presets", () => {
  it("finds the preset names in an animation value", () => {
    expect(animationNamesIn("spin 1s linear infinite")).toEqual(["spin"]);
    expect(animationNamesIn("fade-in 0.6s ease-out both")).toEqual(["fade-in"]);
    expect(animationNamesIn("unknown 1s")).toEqual([]);
  });

  it("emits keyframes only for the requested presets", () => {
    const css = keyframesCss(["spin"]);
    expect(css).toContain("@keyframes spin");
    expect(css).not.toContain("@keyframes pulse");
  });

  it("emits keyframes in the export only when an element uses the animation", () => {
    const plain = generateResponsiveCss(heroSectionDocument);
    expect(plain).not.toContain("@keyframes");

    const doc = structuredClone(heroSectionDocument);
    doc.root.children[0].styles.base = {
      ...doc.root.children[0].styles.base,
      animation: "spin 1s linear infinite",
    };
    const css = generateResponsiveCss(doc);
    expect(css).toContain("@keyframes spin");
    expect(css).toContain("animation: spin 1s linear infinite;");
  });
});

describe("effects and motion section", () => {
  it("hides animation and transitions for section, container and flex", () => {
    for (const type of ["section", "container", "flex"] as const) {
      expect(field("animation").when!({ type, display: undefined })).toBe(false);
    }
  });

  it("shows transform for every element, including section, container and flex", () => {
    for (const type of ["section", "container", "flex", "button", "card"] as const) {
      expect(field("transform").when).toBeUndefined();
    }
  });

  it("is shown for other elements", () => {
    for (const type of ["button", "heading", "card", "image"] as const) {
      expect(field("animation").when!({ type, display: undefined })).toBe(true);
    }
  });
});
