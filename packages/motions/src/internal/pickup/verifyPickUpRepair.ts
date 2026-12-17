import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";

/**
 * Inspect the repaired span in order, including its grip between keys.
 *
 * A clamped wrist can differ from the requested frame. Compare with the
 * original acquisition at the same instant to avoid accumulating slip
 * when two repairs overlap. Only the moved reader checks body clearance.
 */
export function verifyPickUpRepair(
  probes: ReadonlySet<number>,
  closed: number,
  end: number,
  subject: string,
  side: AutoMovieHumanSide,
  offset: number,
  read: (
    time: number,
    at: number,
    baseline: boolean,
  ) => IAutoMovieResult<IAutoMovieResolvedBone, IAutoMovieMotionError, null>,
): readonly IAutoMovieMotionError[] | undefined {
  for (const time of [...probes].sort(
    (a: number, b: number): number => a - b,
  )) {
    const at: number = humanOutgoingTrackSecond(time, end);
    const actual: ReturnType<typeof read> = read(time, at, false);
    if (!actual.success) return actual.errors;
    if (time < closed) continue;
    const expected: ReturnType<typeof read> = read(time, at, true);
    if (!expected.success) return expected.errors;
    const distance: number = AutoMovieCoreVector3.distance(
      expected.value.worldPosition,
      actual.value.worldPosition,
    );
    const angle: number = AutoMovieCoreQuaternion.angle(
      expected.value.worldRotation, actual.value.worldRotation,
    ) * 180 / Math.PI;
    if (
      distance > AutoMovieCoreFilmTolerance.REFINEMENT ||
      angle > AutoMovieCoreRomTolerance
    )
      return [toHumanMotionError({
        performer: subject, kind: "reach", axis: "arm",
        value: distance > AutoMovieCoreFilmTolerance.REFINEMENT ? distance : angle,
        reason: `the repaired ${side} pickup moves the held wrist by ${distance} m and ${angle} degrees at ${at} s`,
        fix: "move the prop clear of the body or use the other hand",
      }, offset + at)];
  }
  return undefined;
}
