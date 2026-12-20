import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";

export interface IPhysicalSupportSpanContactsSplitEdge {
  a: PhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  length: number;
  face: readonly number[];
  split(pivot: IPhysicalSupportSpanContactsSplitPivot): number[];
}
