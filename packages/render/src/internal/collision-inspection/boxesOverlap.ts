import type { IHierarchy } from "./IHierarchy";

/** Whether the boxes of two nodes or triangles meet. */
export function boxesOverlap(
  a: Pick<IHierarchy, "low" | "high">,
  b: Pick<IHierarchy, "low" | "high">,
): boolean {
  return (
    a.low[0]! <= b.high[0]! &&
    b.low[0]! <= a.high[0]! &&
    a.low[1]! <= b.high[1]! &&
    b.low[1]! <= a.high[1]! &&
    a.low[2]! <= b.high[2]! &&
    b.low[2]! <= a.high[2]!
  );
}
