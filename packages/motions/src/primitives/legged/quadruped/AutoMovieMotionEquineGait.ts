import { EQUINE_GAIT_BREEDS } from "../../../internal/quadruped-gait/EQUINE_GAIT_BREEDS";
import type { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

/** The gaits of each horse breed. */
export namespace AutoMovieMotionEquineGait {
  /** The horse breeds with a gait table, under the names their models take. */
  export type Breed =
    | "warmblood"
    | "icelandic"
    | "walking"
    | "racking"
    | "foxTrotter"
    | "peruvian"
    | "pasoFino";

  /**
   * Each breed's gaits, for the `table` of `AutoMovieMotionLegged`.
   *
   * Every breed has the horse's walk, trot, canter and gallop, which the speed
   * chooses, and its passage, piaffe and rein-back. A breed's own gaits are taken
   * only when named: the Icelandic horse's `tolt` and `pace`, the walking
   * horse's `runningWalk`, the racking horse's `rack`, the fox trotter's
   * `foxTrot`, the Peruvian Paso's `pasoLlano` and the Paso Fino's `pasoCorto`.
   */
  export const TABLES: Readonly<
    Record<Breed, AutoMovieMotionQuadrupedGait.ITable>
  > = EQUINE_GAIT_BREEDS;
}
