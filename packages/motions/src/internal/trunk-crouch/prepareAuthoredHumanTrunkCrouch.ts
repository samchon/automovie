import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanTrunkCrouchCandidate } from "./prepareHumanTrunkCrouchCandidate";

/**
 * Lower the hips into a crouch over planted legs.
 *
 * Squat depth follows Escamilla (2001). Ankle dorsiflexion follows Hyodo
 * et al. (2017), and descent joint order follows Zawadka et al. (2020).
 *
 * @returns The part or a finding of kind `parameter`: on `depth` or `pitch`
 *   when it is negative (fix: give 0 or more); on `depth` when a depth in
 *   metres still takes a planted leg's hip, knee or ankle past its flexion range
 *   over the flat feet, with `feasible` the deepest depth those feet allow
 *   (fix: crouch less deep, move the hips back, or give a knee depth); on
 *   `depth.degrees` when a knee depth is not positive (fix: give the knee's
 *   flexion in positive degrees), or when its thigh leaves the hip's flexion
 *   range no room, with `feasible` the deepest knee flexion the heels allow
 *   (fix: crouch less deep, or raise the heels with `heels: "up"`); on `back`
 *   or `legs` given with a knee depth, which places the hips by the legs'
 *   geometry and plants both (fix: omit them, or give the depth in metres).
 */
export function prepareAuthoredHumanTrunkCrouch<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const candidate: ReturnType<typeof prepareHumanTrunkCrouchCandidate<Instant>> =
    prepareHumanTrunkCrouchCandidate(context, props);
  return candidate.success
    ? { ...candidate, value: candidate.value.complete() }
    : candidate;
}
