import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStepFootScheduled } from "../walk-step-schedule/IWalkStepFootScheduled";

/**
 * The two scheduled feet at an action second.
 */
export type IWalkLocomoteGroundScheduledFeet = Record<AutoMovieHumanSide, IWalkStepFootScheduled>;
