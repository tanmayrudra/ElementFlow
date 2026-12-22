import { describe, expect, it } from "vitest";
import { insertionPoint, type ChildBox } from "@/features/visual-editor/canvas/hit-test";

function box(id: string, left: number, top: number, width: number, height: number): ChildBox {
  return { id, rect: { left, top, width, height } };
}

describe("insertionPoint", () => {
  const stacked = [box("a", 0, 0, 100, 40), box("b", 0, 60, 100, 40), box("c", 0, 120, 100, 40)];

  it("inserts before the first child when the pointer is above it", () => {
    expect(insertionPoint(stacked, 50, 5)).toMatchObject({ child: { id: "a" }, position: "before" });
  });

  it("inserts into the gap between two stacked children, before the one below", () => {
    expect(insertionPoint(stacked, 50, 50)).toMatchObject({ child: { id: "b" }, position: "before" });
  });

  it("inserts after the last child when the pointer is below all of them", () => {
    expect(insertionPoint(stacked, 50, 300)).toMatchObject({ child: { id: "c" }, position: "after" });
  });

  it("compares x for children laid out in a row", () => {
    const row = [box("a", 0, 0, 50, 40), box("b", 60, 0, 50, 40)];
    expect(insertionPoint(row, 20, 20)).toMatchObject({ child: { id: "a" }, position: "before" });
    expect(insertionPoint(row, 80, 20)).toMatchObject({ child: { id: "b" }, position: "before" });
    expect(insertionPoint(row, 90, 20)).toMatchObject({ child: { id: "b" }, position: "after" });
    expect(insertionPoint(row, 200, 20)).toMatchObject({ child: { id: "b" }, position: "after" });
  });

  it("has no answer without children", () => {
    expect(insertionPoint([], 0, 0)).toBeNull();
  });
});
