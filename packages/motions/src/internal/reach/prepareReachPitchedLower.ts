import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { SCAN } from "../bend-lowering/SCAN";
import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { prepareHumanTrunkInfluence } from "../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStanceKeys } from "../trunk-authoring/prepareHumanTrunkStanceKeys";
import type { IHumanTrunkCrouchCandidate } from "../trunk-crouch/IHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchCandidate } from "../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { humanTrunkPoseKneeInclineReach } from "../trunk-pose/humanTrunkPoseKneeInclineReach";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import type { IReachMiss } from "./IReachMiss";
import { prepareReachDepth } from "./prepareReachDepth";
import { reachesLowered } from "./reachesLowered";

/**
 * The least inclination that lets the upright lowering of a reach fit over
 * the planted feet, for a ladder that names both a lowering and a lean once
 * the upright lowering is deeper than those feet allow.
 *
 * Inclining the trunk carries the shoulder forward and down, so the hips need
 * sink less. At each inclination intersect the admissible vertical travel of
 * every goal with the room of both planted legs. The inclination is shared by the pelvis and the spine
 * (`HUMAN_TRUNK_POSE_RHYTHM`) up to the farthest a crouch inclines
 * (`humanTrunkPoseKneeInclineReach`), and the least that fits is found as the
 * bend law finds its pitch (`prepareBendLowerPitch`): the first of every
 * `SCAN` degrees that fits, refined by bisection from the one before. The
 * crouch it gives is then prepared and read where each goal arrives, its
 * target read again there, which must keep the goal within the arm
 * (`reachesLowered`).
 *
 * Parameter context: The action's context.
 * Parameter side: The reaching arm's side.
 * Returns: The reader, from the crouch's window and the goals' misses, of the
 * prepared crouch; none when no inclination fits.
 */
export function prepareReachPitchedLower(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (
  window: Omit<
    IAutoMovieMotionHumanTrunk.ICrouch<string>,
    "back" | "depth" | "legs" | "pitch"
  >,
  misses: readonly IReachMiss[],
) => IAutoMovieResult<IHumanTrunkCrouchCandidate | undefined, IAutoMovieMotionError, null> {
  const { body } = context;
  const legs: readonly AutoMovieHumanSide[] = ["left", "right"];
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, `${side}Arm`);
  const roomOf: ReturnType<typeof prepareHumanTrunkCrouchRoom> =
    prepareHumanTrunkCrouchRoom(body, legs);
  const pitchLimit: number = humanTrunkPoseKneeInclineReach();
  return (window, misses) => {
    if (misses.length === 0) return { success: true, value: undefined };
    const timed: ReturnType<typeof prepareHumanTrunkInfluence> =
      prepareHumanTrunkInfluence(context, { ...window, depth: 0, pitch: 0 });
    if (!timed.success) return { success: true, value: undefined };
    const { influence } = timed.value;
    const stance: ReturnType<typeof prepareReadHumanStanceObservation> =
      prepareReadHumanStanceObservation(context, window.phases.end);
    const initial: ReturnType<typeof stance> = stance(influence.start);
    if (!initial.success) return { success: true, value: undefined };
    const standing: IAutoMovieMotionHumanPosture = initial.value;
    // The stance beneath each of the crouch's keys, read once: the crouch is
    // admitted on every key's room (`prepareHumanTrunkCrouchCandidate`), and a
    // crouch held to its window's end keys a stance the goals never read.
    const beneath: ReturnType<typeof prepareHumanTrunkStanceKeys> =
      prepareHumanTrunkStanceKeys(
        influenceKeyTimes(influence, false),
        stance,
        influence.start,
        standing,
        (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => posture,
      );
    if (!beneath.success) return { success: true, value: undefined };
    const keys: readonly IHumanChangeKey[] = beneath.value;
    const solve: ReturnType<typeof prepareReachDepth> =
      prepareReachDepth(influence, keys, misses, check, roomOf);
    const base: IHumanTrunkPoseCrouchFit = prepareHumanTrunkPoseCrouch(
      { body, standing, depth: 0, pitch: 0, back: 0, legs },
      null,
    );
    function lowering(pitch: number): number | null {
      return solve(
        (depth: number): IHumanTrunkPoseCrouchFit => ({ ...base, depth, pitch }),
        false,
      );
    }
    let lo: number = 0;
    let hi: number = Math.min(SCAN, pitchLimit);
    let found: number | null = lowering(hi);
    while (found === null && hi < pitchLimit) {
      lo = hi;
      hi = Math.min(hi + SCAN, pitchLimit);
      found = lowering(hi);
    }
    if (found === null) return { success: true, value: undefined };
    for (let i: number = 0; i < 30; i++) {
      const mid: number = (lo + hi) / 2;
      const at: number | null = lowering(mid);
      if (at === null) lo = mid;
      else {
        hi = mid;
        found = at;
      }
    }
    const pitch: number = hi;
    const drop: number = found;
    // The prepared crouch, read where each goal arrives, keeps it within the
    // arm.
    const fitted: ReturnType<typeof prepareHumanTrunkCrouchCandidate<string>> =
      prepareHumanTrunkCrouchCandidate(
        context,
        { ...window, depth: drop, pitch },
        [side],
      );
    if (
      !fitted.success ||
      !reachesLowered(context, check, fitted.value.trunk, misses)
    )
      return { success: true, value: undefined };
    return withContactWarnings({ success: true, value: fitted.value }, fitted);
  };
}
