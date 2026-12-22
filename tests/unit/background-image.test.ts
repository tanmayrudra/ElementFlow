import { describe, expect, it } from "vitest";
import { generateResponsiveCss } from "@/core/responsive/responsive-css";
import { applyNodeChange } from "@/core/editor/commands";
import { resolveNodeStyle } from "@/core/renderer/style-resolver";
import { createNode } from "@/core/editor/node-factory";
import { backgroundImageCss, isSafeBackgroundImage } from "@/core/schema/style-properties";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";

describe("background image URLs", () => {
  it("accepts https and site-relative images", () => {
    expect(isSafeBackgroundImage("https://cdn.example.com/hero.png")).toBe(true);
    expect(isSafeBackgroundImage("/uploads/hero.png")).toBe(true);
  });

  it("rejects anything that could leave the url() quotes or use another scheme", () => {
    for (const bad of [
      "javascript:alert(1)",
      "//evil.example/x.png",
      'https://x.example/a"b.png',
      "https://x.example/a)b.png",
      "https://x.example/a b.png",
      "http://insecure.example/a.png",
    ]) {
      expect(isSafeBackgroundImage(bad)).toBe(false);
      expect(backgroundImageCss(bad)).toBeNull();
    }
  });

  it("wraps a safe URL in url() for CSS", () => {
    expect(backgroundImageCss("/uploads/hero.png")).toBe('url("/uploads/hero.png")');
  });

  it("emits background-image in the generated CSS for a node", () => {
    const doc = structuredClone(heroSectionDocument);
    doc.root.styles.base = { ...doc.root.styles.base, backgroundImage: "/uploads/hero.png" };
    expect(generateResponsiveCss(doc)).toContain('background-image: url("/uploads/hero.png");');
  });

  it("applies the wrapped image in the preview styles", () => {
    const node = createNode("section", { styles: { backgroundImage: "/uploads/hero.png" } });
    expect(resolveNodeStyle(node, "desktop", heroSectionDocument.tokens).backgroundImage).toBe(
      'url("/uploads/hero.png")',
    );
  });

  it("refuses to store an unsafe background image", () => {
    const result = applyNodeChange(
      heroSectionDocument,
      heroSectionDocument.root.id,
      { styles: { backgroundImage: "javascript:alert(1)" } },
      "desktop",
    );
    expect(result.ok).toBe(false);
  });
});
