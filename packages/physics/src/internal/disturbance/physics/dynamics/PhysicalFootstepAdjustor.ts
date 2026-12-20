import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";

/** Types used by the disturbance solver. */
export namespace PhysicalFootstepAdjustor {

  /** The footstep after the adjustment. */
  export interface IResult {
    /** Its position. */
    position: PhysicalPlanarPolygon.IPoint;

    /** Whether it moved. */
    adjusted: boolean;
  }


  /** The support and region footsteps are adjusted against. */
  export interface IPrepareInput {
    /** The support foot's centroid. */
    support: PhysicalPlanarPolygon.IPoint;

    /** The capture region, clockwise; empty when there is none. */
    region: readonly PhysicalPlanarPolygon.IPoint[];
  }


  /** A planned footstep. */
  export interface IInput {
    /** The planned footstep's position. */
    position: PhysicalPlanarPolygon.IPoint;

    /** The swing foot's contact outline placed at the footstep. */
    outline: readonly PhysicalPlanarPolygon.IPoint[];
  }
}
