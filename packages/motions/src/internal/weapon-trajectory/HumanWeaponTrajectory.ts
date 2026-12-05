import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The striking action's free trajectory: its posture at a film second before
 * any committed stop moves it.
 *
 * @param t The film time.
 * @param channels Optional demands whose observed values equal the complete
 *   trajectory; unsupported producers return the complete posture.
 * @param projection Optional lazy genuine same-body ROM metadata supplier for
 *   this unchanged-table sample; never retained, and legacy trajectories may
 *   ignore it.
 * @returns The posture.
 */
export type HumanWeaponTrajectory = (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  projection?: () => IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture;
