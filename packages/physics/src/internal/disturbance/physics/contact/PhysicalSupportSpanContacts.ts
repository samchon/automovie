import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";

/** Types used by the disturbance solver. */
export namespace PhysicalSupportSpanContacts {

  /** A planted limb's contact on the floor. */
  export interface IContact {
    /** The limb's support endpoint bone, a footfall-pattern limb. */
    bone: string;

    /** Its floor witnesses, world x and z; one point for a point contact. */
    points: readonly IContactPoint[];
  }


  /** A reach limit whose radius is fixed and centre may move with the body. */
  export interface IReachAt<State> extends Omit<IReach, "center"> {
    /** The fixed centre, or the reader of the centre at a body state. */
    center:
      | PhysicalPlanarPolygon.IPoint
      | ((state: State) => PhysicalPlanarPolygon.IPoint);
  }


  /** The pivot of `prepareLoads`'s reader. */
  export interface ILoadsPivot {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }


  /** A planted contact's share of the weight. */
  export interface ILoad {
    /** The contact's bone. */
    bone: string;

    /** Its share of m g at the pivot, the shares summing to one. */
    share: number;
  }


  /** One element of `points` of `IContact`. */
  export interface IContactPoint {
    /** The world x coordinate, metres. */
    x: number;

    /** The world z coordinate, metres. */
    z: number;
  }


  /** A disc the swinging limb can reach, in the frame of {@link world}. */
  export interface IReach {
    /** Its centre. */
    center: PhysicalPlanarPolygon.IPoint;

    /** Its radius, metres. */
    radius: number;
  }
}
