import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { QUADRUPED_GAIT_TABLES } from "../../../internal/quadruped-gait/QUADRUPED_GAIT_TABLES";

/** The measured gaits of each four-legged species. */
export namespace AutoMovieMotionQuadrupedGait {
  /** The animals with a gait table, under the names their models carry. */
  export type Kind =
    | "horse"
    | "pony"
    | "donkey"
    | "mule"
    | "dog"
    | "cat"
    | "ox"
    | "camel"
    | "deer";

  /** A four-legged species' gaits. */
  export type ITable = IAutoMovieGaitTable<
    AutoMovieQuadrupedGait,
    AutoMovieQuadrupedLimb
  >;

  /**
   * Each kind's gaits, for the `table` of `AutoMovieMotionLegged`.
   *
   * The pony, the donkey and the mule take the horse's table, read at equal
   * Froude number. Bullimore and Burn 2006, J Exp Biol 209:455, found that
   * scaling to hold across trotting horses of 86 to 714 kg. No study gives the
   * donkey's or the mule's own duty factors, phases or transitions.
   */
  export const TABLES: Readonly<Record<Kind, ITable>> = QUADRUPED_GAIT_TABLES;
}
