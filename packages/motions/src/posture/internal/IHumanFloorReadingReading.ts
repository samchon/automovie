import type { IAutoMovieVector3, IAutoMovieQuaternion, AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";

/*
 * A posture's actual collider and goal readings, with indices linking bearing
 * parts, colliders and their smooth support candidates.
 */
export interface IHumanFloorReadingReading {
  /*
   * Each bearing part's lowest height, metres, in the order given.
   */
  parts: number[];

  /*
   * Each bearing part's colliders, as indices into `lows`, in the order
   * given.
   */
  members: number[][];

  /*
   * Each target point's place, world metres, in the order given.
   */
  points: IAutoMovieVector3[];

  /*
   * Each target's bone's world rotation, in the order given.
   */
  turns: IAutoMovieQuaternion[];

  /*
   * Each collider's lowest height, metres, in the colliders' order.
   */
  lows: number[];

  /*
   * Each collider's bone, in the colliders' order.
   */
  owners: AutoMovieHumanoidBone[];

  /*
   * Each support candidate's lowest height, metres: the heights a collider's
   * lowest point is the least of, each a smooth function of the posture.
   */
  heights: number[];

  /*
   * Each support candidate's point, world metres: a sphere's centre, each end
   * centre of a capsule, each corner of a box, each vertex of a hull, the
   * point the candidate's height moves with.
   */
  spots: IAutoMovieVector3[];

  /*
   * Each support candidate's collider, as an index into `lows`.
   */
  of: number[];

  /*
   * The posed bones read.
   */
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
}
