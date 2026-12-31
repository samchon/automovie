import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** A solid that something may meet: one that is led, or one of a rigid body that is moved here. */
export interface ILooseSolid {
  /** The link as the contract names it. */
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** The solid in the frame of the link of its body, or in that of its own link when this one moves there. */
  readonly solid: IAutoMovieRigSolid;

  /** Its material, or `null` when it is unknown. */
  readonly material: IAutoMovieRigMaterial | null;

  /** Metres that the middle of cords, sheets and volumes keeps at least from it where they touch. 0 for one of a rigid body. */
  readonly clearance: number;

  /** Number of the rigid body that carries it, or -1 for a led one. */
  readonly rigid: number;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;

  /**
   * Metres from its middle to the nearest side. So deep the nearest side is still the one by
   * which something came in. 0 for a surface of triangles and a ground.
   */
  readonly inner: number;

  /**
   * The triangles of an open surface in the frame of the link, where a rigid body may cut it.
   * `null` for everything that has an inside.
   */
  readonly sheet: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy | null;
}
