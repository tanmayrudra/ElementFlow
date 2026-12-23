import { describe, expect, it } from "vitest";
import { STYLE_SECTIONS, type StyleFieldContext } from "@/features/visual-editor/inspector/style-fields";

function visibleProperties(context: StyleFieldContext): string[] {
  return STYLE_SECTIONS.flatMap((section) =>
    section.fields
      .filter((field) => !field.when || field.when(context))
      .map((field) => field.property),
  );
}

describe("style fields for elements that cannot show text", () => {
  it("hides typography and text colour for an image", () => {
    const shown = visibleProperties({ type: "image", display: undefined });
    for (const property of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "textAlign", "color", "caretColor", "accentColor"]) {
      expect(shown, property).not.toContain(property);
    }
  });

  it("keeps the image's box, background, border and effects", () => {
    const shown = visibleProperties({ type: "image", display: undefined });
    for (const property of ["width", "margin", "backgroundColor", "borderRadius", "objectFit", "opacity"]) {
      expect(shown, property).toContain(property);
    }
  });

  it("still shows typography for a paragraph", () => {
    const shown = visibleProperties({ type: "paragraph", display: undefined });
    expect(shown).toContain("fontSize");
    expect(shown).toContain("color");
  });
});
