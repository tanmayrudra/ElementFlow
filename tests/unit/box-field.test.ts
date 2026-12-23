import { describe, expect, it } from "vitest";
import { buildBox, parseBox } from "@/features/visual-editor/inspector/box-field";

describe("margin and padding block", () => {
  it("reads every shorthand form into four sides", () => {
    expect(parseBox("8px")).toEqual({ top: "8px", right: "8px", bottom: "8px", left: "8px" });
    expect(parseBox("0 auto")).toEqual({ top: "0", right: "auto", bottom: "0", left: "auto" });
    expect(parseBox("10px 20px 30px")).toEqual({ top: "10px", right: "20px", bottom: "30px", left: "20px" });
    expect(parseBox("1px 2px 3px 4px")).toEqual({ top: "1px", right: "2px", bottom: "3px", left: "4px" });
  });

  it("writes the shortest shorthand", () => {
    expect(buildBox({ top: "16px", right: "16px", bottom: "16px", left: "16px" })).toBe("16px");
    expect(buildBox({ top: "16px", right: "24px", bottom: "16px", left: "24px" })).toBe("16px 24px");
    expect(buildBox({ top: "10px", right: "20px", bottom: "30px", left: "20px" })).toBe("10px 20px 30px");
    expect(buildBox({ top: "1px", right: "2px", bottom: "3px", left: "4px" })).toBe("1px 2px 3px 4px");
  });

  it("round-trips the common values", () => {
    for (const value of ["16px 24px", "0 auto", "10px 20px 30px", "8px"]) {
      expect(buildBox(parseBox(value)!)).toBe(value);
    }
  });

  it("treats blank sides as 0 and blank everywhere as no value", () => {
    expect(buildBox({ top: "", right: "", bottom: "", left: "" })).toBe("");
    expect(buildBox({ top: "5px", right: "", bottom: "", left: "" })).toBe("5px 0 0");
  });

  it("returns null for values the side boxes cannot show", () => {
    expect(parseBox("calc(10px + 2%)")).toBeNull();
    expect(parseBox("1 2 3 4 5")).toBeNull();
  });
});
