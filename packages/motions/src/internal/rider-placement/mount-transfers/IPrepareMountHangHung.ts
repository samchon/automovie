import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IPrepareCoupledMountKey } from "./IPrepareCoupledMountKey";

/**
 * A seated key in irons hung for its legs.
 */
export interface IPrepareMountHangHung {
  /**
   * The seated posture and its feet's goals on the hung treads.
   */
  key: IPrepareCoupledMountKey;

  /**
   * Each hanging iron's swing, degrees, and each leather's travel, metres,
   * by articulation id; none for irons that do not hang.
   */
  state: Readonly<Record<string, number>>;

  /**
   * Each side's hanging iron's articulation ids, which `state` holds; none
   * for irons that do not hang.
   */
  irons: Readonly<Record<AutoMovieHumanSide, readonly string[]>>;

  /**
   * Each side's stirrup leather's articulation id, whose `state` holds the
   * length set for this rider in metres of tread drop; none for irons of fixed
   * length.
   */
  leathers: Readonly<Record<AutoMovieHumanSide, readonly string[]>>;
}
