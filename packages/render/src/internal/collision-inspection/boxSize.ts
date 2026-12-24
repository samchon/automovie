import type { IHierarchy } from "./IHierarchy";

/** The three sides of a node's box together, which tells the larger of two. */
export function boxSize(node: Pick<IHierarchy, "low" | "high">): number {
  return (
    node.high[0]! -
    node.low[0]! +
    (node.high[1]! - node.low[1]!) +
    (node.high[2]! - node.low[2]!)
  );
}
