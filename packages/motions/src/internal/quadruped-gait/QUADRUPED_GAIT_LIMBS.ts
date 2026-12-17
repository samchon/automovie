import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

/** The limbs in gait-table order, starting at the reference foot. */
export const QUADRUPED_GAIT_LIMBS: readonly IAutoMovieGaitTable.ILimb<AutoMovieQuadrupedLimb>[] = [
  { effector: "leftFore", pair: "fore", side: "left" },
  { effector: "rightFore", pair: "fore", side: "right" },
  { effector: "leftHind", pair: "hind", side: "left" },
  { effector: "rightHind", pair: "hind", side: "right" },
];
