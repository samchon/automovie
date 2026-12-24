import type { IAutoMovieRigLooseCord, IAutoMovieRigMaterial } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** One cord and where it stands among all points of the request. */
export interface ILooseCord {
  /** Place of its body in the list of bodies. */
  readonly index: number;

  /** The part as the contract names it. */
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** What the rig declares. */
  readonly cord: IAutoMovieRigLooseCord;

  /** Its material, or `null` when the rig has none with that id. */
  readonly material: IAutoMovieRigMaterial | null;

  /** Number of its first point among all points. */
  readonly first: number;

  /** How many points it has. */
  readonly count: number;

  /** Number of its first piece among all pieces. */
  readonly start: number;

  /** How many pieces it has. */
  readonly pieces: number;
}
