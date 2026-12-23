import { describe, expect, it } from "vitest";
import { applyNodeChange } from "@/core/editor/commands";
import { generateResponsiveCss } from "@/core/responsive/responsive-css";
import { resolveNodeStyle } from "@/core/renderer/style-resolver";
import { createNode } from "@/core/editor/node-factory";
import { parseCustomCss } from "@/core/schema/custom-css";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";

describe("custom CSS", () => {
  it("parses declarations, one per line or semicolon", () => {
    const result = parseCustomCss("outline: 2px dashed red;\n  transition: all 0.2s ease ;");
    expect(result).toEqual({
      ok: true,
      declarations: [
        { property: "outline", value: "2px dashed red" },
        { property: "transition", value: "all 0.2s ease" },
      ],
    });
  });

  it("rejects selectors, url(), braces, comments and bad names", () => {
    for (const bad of [
      "color red",
      "background: url(evil.png)",
      "color: red } body { display: none",
      "color: red /* x */",
      "@import url(x.css)",
      "-x: 1",
      "COLOR: red; ::after { color: blue }",
    ]) {
      expect(parseCustomCss(bad).ok, bad).toBe(false);
    }
  });

  it("stores custom CSS on the element and rejects bad text", () => {
    const node = createNode("button");
    const doc = structuredClone(heroSectionDocument);
    doc.root.children = [node];
    const ok = applyNodeChange(doc, node.id, { customCss: "outline: 1px solid red;" }, "desktop");
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.value.root.children[0].styles.custom).toBe("outline: 1px solid red;");

    const bad = applyNodeChange(doc, node.id, { customCss: "background: url(x)" }, "desktop");
    expect(bad.ok).toBe(false);
  });

  it("writes the declarations into the exported rule for that element", () => {
    const node = createNode("button");
    node.styles.custom = "outline: 1px solid red;";
    const doc = structuredClone(heroSectionDocument);
    doc.root.children = [node];
    expect(generateResponsiveCss(doc)).toContain("outline: 1px solid red;");
  });

  it("applies the declarations to the canvas style, camelCased", () => {
    const node = createNode("button");
    node.styles.custom = "transition-duration: 300ms;";
    const style = resolveNodeStyle(node, "desktop", {} as never);
    expect((style as Record<string, unknown>).transitionDuration).toBe("300ms");
  });
});

describe("unbalanced values", () => {
  it("refuses a style value with an unclosed bracket, so the export stays valid", async () => {
    const { isWellFormedStyleValue: isSafeStyleValue } = await import("@/core/schema/style-properties");
    expect(isSafeStyleValue("matrix(1, 0, 0")).toBe(false);
    expect(isSafeStyleValue("translate(12px, 0px))")).toBe(false);
    expect(isSafeStyleValue("translate(12px, 0px)")).toBe(true);
  });

  it("skips a stored unbalanced transform in the generated CSS", () => {
    const node = createNode("button", { styles: { transform: "matrix(1, 0, 0" } });
    const doc = structuredClone(heroSectionDocument);
    doc.root.children = [node];
    const css = generateResponsiveCss(doc);
    expect(css).not.toContain("matrix(1, 0, 0");
    expect(css.split("(").length - 1).toBe(css.split(")").length - 1);
  });
});
