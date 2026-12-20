import { prepareSortedPlanarHull } from "../convex-hull/prepareSortedPlanarHull";

/** Walk a sorted floor-frame point set's hull, counter-clockwise. */
export const walkFloorHull: <Point extends Readonly<Record<"x" | "y", number>>>(
  sorted: readonly Point[],
) => Point[] = prepareSortedPlanarHull("x", "y");
