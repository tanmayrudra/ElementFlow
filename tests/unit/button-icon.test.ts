import { describe, expect, it } from "vitest";
import { generateComponent } from "@/core/generators";
import { createNode } from "@/core/editor/node-factory";
import { NODE_DEFINITIONS } from "@/core/schema/node-types";
import { componentDocumentSchema, type ComponentDocument } from "@/core/schema/component.schema";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";

function withButtons(buttons: ReturnType<typeof createNode>[]): ComponentDocument {
  return {
    ...heroSectionDocument,
    root: { ...heroSectionDocument.root, children: buttons },
  };
}

function button(id: string, props: Record<string, unknown>) {
  return createNode("button", { id, props: { label: "Get started", ...props } });
}

function htmlOf(result: Awaited<ReturnType<typeof generateComponent>>) {
  return result.files.map((file) => file.content).join("\n");
}

describe("button icon props", () => {
  it("accepts a button with an icon and a position", () => {
    const doc = withButtons([button("b1", { icon: "arrow-right", iconPosition: "end" })]);
    expect(componentDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("rejects an icon name outside the allowlist", () => {
    const result = NODE_DEFINITIONS.button.propsSchema.safeParse({
      label: "Go",
      icon: "not-an-icon",
    });
    expect(result.success).toBe(false);
  });

  it("starts new buttons with the icon before the label and a row layout", () => {
    expect(NODE_DEFINITIONS.button.defaultProps).toMatchObject({ iconPosition: "start" });
    expect(NODE_DEFINITIONS.button.defaultStyles).toMatchObject({ display: "inline-flex" });
  });
});

describe("button icon export", () => {
  it("places the icon before the label in HTML when the position is start", async () => {
    const doc = withButtons([button("b1", { icon: "star", iconPosition: "start" })]);
    const html = htmlOf(await generateComponent(doc, "html"));
    const match = html.match(/<button[^>]*>([\s\S]*?)<\/button>/);
    expect(match).not.toBeNull();
    const inner = match![1];
    expect(inner.indexOf("<svg")).toBeLessThan(inner.indexOf("Get started"));
  });

  it("places the icon after the label in HTML when the position is end", async () => {
    const doc = withButtons([button("b1", { icon: "star", iconPosition: "end" })]);
    const html = htmlOf(await generateComponent(doc, "html"));
    const inner = html.match(/<button[^>]*>([\s\S]*?)<\/button>/)![1];
    expect(inner.indexOf("Get started")).toBeLessThan(inner.indexOf("<svg"));
  });

  it("sizes the icon to the text", async () => {
    const doc = withButtons([button("b1", { icon: "star" })]);
    const html = htmlOf(await generateComponent(doc, "html"));
    expect(html).toMatch(/<svg[^>]*width="1em"[^>]*height="1em"/);
  });

  it("imports the icon component for React and places it in the button", async () => {
    const doc = withButtons([button("b1", { icon: "arrow-right", iconPosition: "end" })]);
    const result = await generateComponent(doc, "react");
    const source = htmlOf(result);
    expect(source).toContain("LucideArrowRight");
    expect(source).toMatch(/Get started\{?"?[\s\S]*?<LucideArrowRight/);
  });

  it("leaves buttons without an icon unchanged", async () => {
    const doc = withButtons([button("b1", {})]);
    const html = htmlOf(await generateComponent(doc, "html"));
    expect(html).not.toMatch(/<button[^>]*>\s*<svg/);
  });
});

describe("icon row layout", () => {
  it("adds the row layout to an existing icon button without overriding its own styles", async () => {
    const { applyButtonIconLayout } = await import("@/core/schema/button-icon");
    const doc = withButtons([
      button("b1", { icon: "star" }),
      createNode("button", {
        id: "b2",
        props: { label: "Plain" },
        styles: { display: "block" },
      }),
    ]);
    const [withIcon, plain] = applyButtonIconLayout(doc).root.children;
    expect(withIcon.styles.base).toMatchObject({ display: "inline-flex", gap: "0.5em" });
    expect(plain.styles.base).toMatchObject({ display: "block" });

    const explicit = applyButtonIconLayout(
      withButtons([
        createNode("button", {
          id: "b3",
          props: { label: "Own", icon: "star" },
          styles: { display: "block" },
        }),
      ]),
    ).root.children[0];
    expect(explicit.styles.base.display).toBe("block");
  });
});
