import { describe, expect, it } from "vitest";
import { applyNodeChange } from "@/core/editor/commands";
import { createNode } from "@/core/editor/node-factory";
import { resolveNodeStyle } from "@/core/renderer/style-resolver";
import { generateResponsiveCss } from "@/core/responsive/responsive-css";
import { buildGradient, gradientCss, parseGradient } from "@/core/schema/gradient";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";

describe("gradients", () => {
  it("builds and parses a linear gradient", () => {
    const value = buildGradient({ kind: "linear", angle: 90, from: "#FF0000", to: "#00ff00" });
    expect(value).toBe("linear-gradient(90deg, #ff0000, #00ff00)");
    expect(parseGradient(value)).toEqual({ kind: "linear", angle: 90, from: "#ff0000", to: "#00ff00" });
  });

  it("builds a radial gradient without an angle", () => {
    expect(buildGradient({ kind: "radial", angle: 45, from: "#000000", to: "#ffffff" })).toBe(
      "radial-gradient(#000000, #ffffff)",
    );
  });

  it("accepts only the allowed forms", () => {
    expect(gradientCss("linear-gradient(400deg, #000000, #ffffff)")).toBeNull();
    expect(gradientCss("linear-gradient(90deg, red, blue)")).toBeNull();
    expect(gradientCss("url(x.png)")).toBeNull();
    expect(gradientCss("linear-gradient(0deg, #000000, #ffffff); color: red")).toBeNull();
    expect(gradientCss("linear-gradient(90deg, #000000, #ffffff)")).not.toBeNull();
  });

  it("stores a valid gradient and refuses an invalid one", () => {
    const node = createNode("section");
    const doc = structuredClone(heroSectionDocument);
    doc.root.children = [node];
    const ok = applyNodeChange(
      doc,
      node.id,
      { styles: { backgroundGradient: "linear-gradient(90deg, #000000, #ffffff)" } },
      "desktop",
    );
    expect(ok.ok).toBe(true);
    const bad = applyNodeChange(doc, node.id, { styles: { backgroundGradient: "red" } }, "desktop");
    expect(bad.ok).toBe(false);
  });

  it("emits the gradient as background-image, replacing an image on the same element", () => {
    const node = createNode("section", {
      styles: {
        backgroundImage: "/uploads/hero.png",
        backgroundGradient: "linear-gradient(90deg, #000000, #ffffff)",
      },
    });
    const doc = structuredClone(heroSectionDocument);
    doc.root.children = [node];
    const css = generateResponsiveCss(doc);
    expect(css).toContain("background-image: linear-gradient(90deg, #000000, #ffffff);");
    expect(css).not.toContain("hero.png");
    const style = resolveNodeStyle(node, "desktop", {} as never) as Record<string, unknown>;
    expect(style.backgroundImage).toBe("linear-gradient(90deg, #000000, #ffffff)");
  });
});
