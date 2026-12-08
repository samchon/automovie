import type { IAutoMovieMotionManner } from "@automovie/interface";

import { ACTIONS as HUMAN_EFFORT_ACTIONS } from "../human-effort/human-effort/ACTIONS";

/**
 * Named manners: the eight basic Effort actions of Laban, four moods and the
 * two Shape qualities of the trunk and limbs, as manner records a composition
 * names instead of spelling out factors.
 *
 * The Effort actions are `HumanEffort.ACTIONS`. A mood adds Flow, pace and
 * intensity to an Effort: `weary` is slow, small and heavy, `brisk` quick and
 * direct, `sad` slow, small and bound, `proud` large, free and unhurried.
 * `enclosing` and `spreading` are Shape's two poles as far as a manner
 * reaches them: bound Flow draws the elbows in and shortens the excursions,
 * free Flow releases them outward.
 *
 * Each preset is a plain `IManner`, so a law that reads a manner reads a
 * preset with no further case; the table has no resolver of its own, since
 * `resolve` and `of` take its records. The moods' factors, paces and
 * intensities and the two Shape poles' Flow are provisional: no measured
 * population values were located (sad walks are slower with shorter strides
 * and proud ones larger in direction, Montepare, Goldstein and Clausen 1987,
 * J Nonverbal Behav 11:33; the magnitudes here are not from it).
 *
 * What a preset does to durations and to a normal walk at the reference hip
 * (`IAutoMovieMotionHumanGait` gives the speed model): the Effort actions
 * `punch`, `dab`, `slash` and `flick` take 0.7 times the time (a walk of
 * about 2.2 m/s) and `press`, `glide`, `wring` and `float` 1.3 times (about
 * 1.2 m/s). `weary` takes 1.51 times the time, a walk of about 1.0 m/s, at an
 * intensity of 0.7; `brisk` 0.88 times, about 1.72 m/s, the fast walk where
 * Murtagh et al. 2021 place walking briskly; `sad` 1.39 times, about 1.1 m/s,
 * at an intensity of 0.7; `proud` 1.05 times, about 1.4 m/s; `enclosing` and
 * `spreading` do not change the time. Each is `1 - 0.3 time` over the
 * preset's `pace`.
 */
export const MOTION_MANNER_PRESETS: Readonly<
  Record<IAutoMovieMotionManner.Preset, IAutoMovieMotionManner>
> = {
  punch: { effort: HUMAN_EFFORT_ACTIONS.punch },
  dab: { effort: HUMAN_EFFORT_ACTIONS.dab },
  press: { effort: HUMAN_EFFORT_ACTIONS.press },
  glide: { effort: HUMAN_EFFORT_ACTIONS.glide },
  slash: { effort: HUMAN_EFFORT_ACTIONS.slash },
  flick: { effort: HUMAN_EFFORT_ACTIONS.flick },
  wring: { effort: HUMAN_EFFORT_ACTIONS.wring },
  float: { effort: HUMAN_EFFORT_ACTIONS.float },
  weary: {
    effort: { weight: 0.5, time: -0.7, flow: 0.3 },
    pace: 0.8,
    intensity: 0.7,
  },
  // The fast outdoor pace, where "walk briskly" belongs (Murtagh et al.
  // 2021, Sports Med 51:125): 1.72 m/s against the normal walk's 1.51 m/s
  // at the reference hip, over the quick Effort's 1 - 0.3 * 0.6.
  brisk: { effort: { time: 0.6, space: 0.6 }, pace: (0.82 * 1.72) / 1.51 },
  sad: {
    effort: { weight: -0.3, time: -0.6, flow: 0.7 },
    pace: 0.85,
    intensity: 0.7,
  },
  proud: { effort: { weight: 0.5, space: 0.5, flow: -0.6 }, pace: 0.95 },
  enclosing: { effort: { flow: 1 }, intensity: 0.8 },
  spreading: { effort: { flow: -1 } },
};
