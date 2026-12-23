import { describe, expect, it } from "vitest";
import { applyCopiedStyles } from "@/core/editor/commands";
import { createNode } from "@/core/editor/node-factory";
import type { ComponentDocument } from "@/core/schema/component.schema";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";

function docWith(...children: ReturnType<typeof createNode>[]): ComponentDocument {
  const doc = structuredClone(heroSectionDocument);
  doc.root.children = children;
  return doc;
}

describe("copy and paste style", () => {
  it("applies the copied base declarations and keeps the target's other declarations", () => {
    const source = { base: { backgroundColor: "#ff0000", borderRadius: "8px" } };
    const target = createNode("button", {
      styles: { display: "inline-flex", backgroundColor: "#000000" },
    });
    const doc = docWith(target);
    const result = applyCopiedStyles(doc, target.id, source);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const applied = result.value.root.children[0].styles.base;
    expect(applied).toMatchObject({
      display: "inline-flex",
      backgroundColor: "#ff0000",
      borderRadius: "8px",
    });
  });

  it("copies tablet and mobile overrides too", () => {
    const source = {
      base: {},
      responsive: { tablet: { padding: "8px" }, mobile: { fontSize: "12px" } },
    };
    const target = createNode("button");
    const result = applyCopiedStyles(docWith(target), target.id, source);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const styles = result.value.root.children[0].styles;
    expect(styles.responsive?.tablet).toMatchObject({ padding: "8px" });
    expect(styles.responsive?.mobile).toMatchObject({ fontSize: "12px" });
  });

  it("refuses a copied style that is not safe", () => {
    const target = createNode("button");
    const result = applyCopiedStyles(docWith(target), target.id, {
      base: { backgroundColor: "red; background: url(x)" as never },
    });
    expect(result.ok).toBe(false);
  });
});
