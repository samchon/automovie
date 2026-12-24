import type {
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigLooseVolume,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseMaterial } from "./ILooseMaterial";
import type { ILooseMesh } from "./ILooseMesh";

/** One loose part that is made of points, and where it stands among all points of the request. */
export interface ILooseMatter {
  /** Place of its body in the list of bodies. */
  readonly index: number;

  /** The part as the contract names it. */
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** What the rig declares. */
  readonly declared: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume;

  /** Its materials, that of the whole part first, then those that only runs of its triangles state. */
  readonly materials: readonly ILooseMaterial[];

  /** Number of its first point among all points. */
  readonly first: number;

  /** How many points it has now. */
  readonly count: number;

  /** Metres around each point and between them that belong to it where it touches. A flat cord has half of its thickness. */
  readonly radius: number;

  /** Its points and cells as they are now. */
  readonly mesh: ILooseMesh;

  /** Rest place of each of its points on the shape that the rig declares. */
  readonly rest: Float64Array;
}
