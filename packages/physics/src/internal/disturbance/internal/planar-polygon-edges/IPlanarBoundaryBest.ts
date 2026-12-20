import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/** The nearest boundary point found so far and its distance, metres. */
export interface IPlanarBoundaryBest {
  nearest: PhysicalPlanarPolygon.IPoint;
  distance: number;
}
