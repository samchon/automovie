import type { IAutoMovieMotionHumanToolWork } from "@automovie/interface";

/**
 * The cycle of a work that keeps its own rhythm, seconds: a saw's push and
 * pull at the 2.0 Hz mean spontaneous sawing frequency of Starke and Baber
 * 2017 (PLOS ONE 12:e0173281); a hammer's strike at the 2 Hz its strikers
 * kept without pausing, where at 1 Hz they paused after each impact (Petrič
 * et al. 2017, Front Comput Neurosci 11:45). A screwdriver's 0.7 s has no
 * located measurement (self-paced screwdriving rates are reported only under
 * pacing); a stir's cycle follows from its circle (`STROKE_SPEED`).
 */
export const TOOL_PERIODS: Readonly<
  Record<Exclude<IAutoMovieMotionHumanToolWork.Kind, "stir">, number>
> = {
  hammer: 0.5,
  saw: 0.5,
  screwdriver: 0.7,
};
