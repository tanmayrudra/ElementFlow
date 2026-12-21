import { describe, expect, it } from "vitest";
import { cloneSubtree, collectIds, findNode } from "@/core/editor/tree-operations";
import { heroSectionDocument } from "@/features/component-library/templates/sample-documents";
import { createEditorStore } from "@/features/visual-editor/store/editor.store";

const root = heroSectionDocument.root;

describe("cloneSubtree", () => {
  it("copies the whole subtree with fresh ids that clash with nothing in the document", () => {
    const original = root.children.find((child) => child.children.length > 0)!;
    const copy = cloneSubtree(root, original);

    const existing = collectIds(root);
    expect(existing.has(copy.id)).toBe(false);
    expect(copy.id).not.toBe(original.id);
    expect(copy.children).toHaveLength(original.children.length);
    for (const child of copy.children) expect(existing.has(child.id)).toBe(false);
    expect(copy.type).toBe(original.type);
  });
});

describe("editor store: copy and paste", () => {
  it("pastes a copy after the anchor, with new ids, and selects it", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const first = store.getState().history.present.root.children[0];

    expect(store.getState().copyNode(first.id).ok).toBe(true);
    const result = store.getState().pasteNode(first.id);
    expect(result.ok).toBe(true);

    const children = store.getState().history.present.root.children;
    expect(children).toHaveLength(heroSectionDocument.root.children.length + 1);
    expect(children[1].id).toBe(result.ok ? result.nodeId : undefined);
    expect(children[1].id).not.toBe(first.id);
    expect(store.getState().selectedNodeId).toBe(children[1].id);
  });

  it("refuses to paste a Pro element on a free account and leaves the document alone", () => {
    const store = createEditorStore(heroSectionDocument);
    const first = store.getState().history.present.root.children[0];
    store.getState().copyNode(first.id);
    const before = store.getState().history.present;
    const result = store.getState().pasteNode(first.id);
    expect(result.ok).toBe(false);
    expect(store.getState().history.present).toBe(before);
  });

  it("refuses to copy the root and paste when nothing was copied", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const rootId = store.getState().history.present.root.id;
    expect(store.getState().copyNode(rootId).ok).toBe(false);
    expect(store.getState().pasteNode(rootId).ok).toBe(false);
  });

  it("pastes into the root as its last child when the anchor is the root", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const first = store.getState().history.present.root.children[0];
    store.getState().copyNode(first.id);

    const rootId = store.getState().history.present.root.id;
    const result = store.getState().pasteNode(rootId);
    expect(result.ok).toBe(true);
    const children = store.getState().history.present.root.children;
    expect(children.at(-1)?.id).toBe(result.ok ? result.nodeId : undefined);
  });

  it("keeps the clipboard across pastes, so one copy can be pasted twice", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const first = store.getState().history.present.root.children[0];
    store.getState().copyNode(first.id);
    const a = store.getState().pasteNode(first.id);
    const b = store.getState().pasteNode(first.id);
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(a.nodeId).not.toBe(b.nodeId);
      const present = store.getState().history.present.root;
      expect(findNode(present, a.nodeId!)).not.toBeNull();
      expect(findNode(present, b.nodeId!)).not.toBeNull();
    }
  });

  it("is one undo step, and undo removes the pasted copy", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const first = store.getState().history.present.root.children[0];
    const before = store.getState().history.present.root.children.length;
    store.getState().copyNode(first.id);
    store.getState().pasteNode(first.id);
    expect(store.getState().history.present.root.children).toHaveLength(before + 1);

    store.getState().undo();
    expect(store.getState().history.present.root.children).toHaveLength(before);
  });

  it("does not change the clipboard when a later copy is refused", () => {
    const store = createEditorStore(heroSectionDocument, undefined, { plan: "pro" });
    const first = store.getState().history.present.root.children[0];
    store.getState().copyNode(first.id);
    const clip = store.getState().clipboard;
    store.getState().copyNode(store.getState().history.present.root.id);
    expect(store.getState().clipboard).toBe(clip);
  });
});
