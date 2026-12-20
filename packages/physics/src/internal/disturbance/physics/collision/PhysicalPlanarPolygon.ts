import type { PhysicalIcpPlannerTools } from "../solver/PhysicalIcpPlannerTools";

/** Types used by the disturbance solver. */
export namespace PhysicalPlanarPolygon {
  /** A point of the frame, metres. */
  export interface IPoint {
    /** Forward. */
    x: number;

    /** To the left. */
    y: number;
  }


  /** The `point` argument of `prepareLocal`'s reader. */
  export interface ILocalPoint {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }


  /** A floor frame by its origin and forward unit direction. */
  export interface IFrame {
    /** The origin's world x and z. */
    origin: PhysicalIcpPlannerTools.IFloor;

    /** The forward direction's world x and z, unit length. */
    forward: PhysicalIcpPlannerTools.IFloor;
  }


  /** The result of `prepareWorld`'s reader. */
  export interface IWorldResult {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }
}
