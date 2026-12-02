import { describe, expect, it } from "vitest";
import { constrainTextPosition } from "@/lib/studio-layout";

describe("Studio text placement", () => {
  it("preserves freely chosen coordinates inside the canvas", () => {
    expect(constrainTextPosition({ x: 12, y: 45 }, 40, 10)).toEqual({ x: 12, y: 45 });
  });
  it("keeps the full text box inside the right and bottom edges", () => {
    expect(constrainTextPosition({ x: 95, y: 99 }, 40, 15)).toEqual({ x: 60, y: 85 });
  });
  it("keeps text inside the top and left edges", () => {
    expect(constrainTextPosition({ x: -5, y: -20 }, 30, 10)).toEqual({ x: 0, y: 0 });
  });
});