import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/**
 * The postures of a lunge by its lead side (provisional, ACSM's Guidelines, 11th
 * ed.).
 */
export const LUNGE_SHAPES = {
  /** Standing between repetitions. */
  stood: { both: { raise: 5, elbow: 5 } },

  /** Astride, the lead foot a stride ahead. */
  planted: (lead: AutoMovieHumanSide): Shape => ({
    both: { raise: 5, elbow: 5 },
    [lead]: { hip: 30, knee: 15 },
    [AutoMovieMotionHumanDominance.other(lead)]: { hip: -20, knee: 20 },
  }),

  /** The lead thigh level over an upright shank, the trailing thigh hanging. */
  bottom: (lead: AutoMovieHumanSide): Shape => ({
    both: { raise: 5, elbow: 5 },
    [lead]: { hip: 90, knee: 90, ankle: 0 },
    [AutoMovieMotionHumanDominance.other(lead)]: { hip: 0, knee: 90 },
  }),
} as const;
