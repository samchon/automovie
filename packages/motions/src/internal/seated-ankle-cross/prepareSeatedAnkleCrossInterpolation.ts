import type { IAutoMovieJointPose } from "@automovie/interface";

import type { ISeatedAnkleCrossLegPose } from "./ISeatedAnkleCrossLegPose";

/**
 * Prepare the fitted hip and knee angles along one segment.
 *
 * Read by a segment fraction. The downstream clock owns its timing.
 */
export function prepareSeatedAnkleCrossInterpolation(
  a: ISeatedAnkleCrossLegPose,
  b: ISeatedAnkleCrossLegPose,
): (t: number) => ISeatedAnkleCrossLegPose {
  function between(
    from: IAutoMovieJointPose,
    to: IAutoMovieJointPose,
  ): (t: number) => IAutoMovieJointPose {
    // An angle's start and its change to the end.
    const start = {
      flexion: from.flexion ?? 0,
      abduction: from.abduction ?? 0,
      twist: from.twist ?? 0,
    };
    const change = {
      flexion: (to.flexion ?? 0) - (from.flexion ?? 0),
      abduction: (to.abduction ?? 0) - (from.abduction ?? 0),
      twist: (to.twist ?? 0) - (from.twist ?? 0),
    };
    return (t: number): IAutoMovieJointPose => ({
      bone: from.bone,
      flexion: start.flexion + change.flexion * t,
      abduction: start.abduction + change.abduction * t,
      twist: start.twist + change.twist * t,
    });
  }
  const hip = between(a.hip, b.hip);
  const knee = between(a.knee, b.knee);
  return (t: number): ISeatedAnkleCrossLegPose => ({
    hip: hip(t),
    knee: knee(t),
  });
}
