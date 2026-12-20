import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/** A support's edge: start, direction and the side its centroid is on. */
export interface IPhysicalDisturbanceFollowReentryEdge {
  a: PhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  sign: number;
}
