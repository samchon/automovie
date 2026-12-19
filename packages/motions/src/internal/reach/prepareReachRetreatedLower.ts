import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { prepareHumanTrunkInfluence } from "../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStanceKeys } from "../trunk-authoring/prepareHumanTrunkStanceKeys";
import { prepareInfluenceKeyWeight } from "../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkCrouchCandidate } from "../trunk-crouch/IHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchCandidate } from "../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchLowering } from "../trunk-crouch/prepareHumanTrunkCrouchLowering";
import { prepareHumanTrunkCrouchRetreat } from "../trunk-crouch/prepareHumanTrunkCrouchRetreat";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import type { IReachMiss } from "./IReachMiss";
import { prepareReachDepth } from "./prepareReachDepth";
import { reachesLowered } from "./reachesLowered";

/**
 * The least upright lowering of a reach that fits over the planted feet once
 * the hips take the retreat an unstated crouch takes, for a lowering deeper
 * than those feet allow straight down.
 *
 * The crouch the lower rung recruits states no `back`, so past the loaded
 * ankle's dorsiflexion the hips move back by the least retreat that keeps
 * each planted ankle within its range (`prepareHumanTrunkCrouchRetreat`), the
 * key needing the most per unit of the influence's weight setting it, as
 * `prepareHumanTrunkCrouchCandidate` sets it. The retreat carries the shoulder
 * back as well as down. Intersect all arm intervals on the retreated posture
 * and verify both planted legs after any change in the retreat. The crouch it gives is then
 * prepared and read where each goal arrives, its target read again there,
 * which must keep the goal within the arm (`reachesLowered`). The goals may
 * be several that one crouch serves together.
 *
 * Parameter context: The action's context.
 * Parameter side: The reaching arm's side.
 * Returns: The reader, from the crouch's window and the goals' misses, of the
 * prepared crouch; none when no retreated crouch fits.
 */
export function prepareReachRetreatedLower(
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
  const retreatOf: ReturnType<typeof prepareHumanTrunkCrouchRetreat> =
    prepareHumanTrunkCrouchRetreat(body, legs);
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
    // The stance beneath each of the crouch's keys, read once: the retreat and
    // the room are read at every key, as the crouch reads them.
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
    const weightOf: (t: number) => number = prepareInfluenceKeyWeight(
      influence,
    );
    const solve: ReturnType<typeof prepareReachDepth> =
      prepareReachDepth(influence, keys, misses, check, roomOf);
    const base: IHumanTrunkPoseCrouchFit = prepareHumanTrunkPoseCrouch(
      { body, standing, depth: 0, pitch: 0, back: 0, legs },
      null,
    );
    // The crouch `drop` deep with the hips retreated as far as its keys need;
    // none where no retreat keeps an ankle within its range.
    function retreated(drop: number): IHumanTrunkPoseCrouchFit | undefined {
      const straight: IHumanTrunkPoseCrouchFit = { ...base, depth: drop };
      const lowered: ReturnType<typeof prepareHumanTrunkCrouchLowering> =
        prepareHumanTrunkCrouchLowering(influence, straight);
      let displacement: number = 0;
      for (const key of keys) {
        const weight: number = weightOf(key.time);
        if (weight > 0)
          displacement = Math.max(
            displacement,
            retreatOf(lowered(key.beneath, key.time), straight.feet) / weight,
          );
      }
      if (!Number.isFinite(displacement)) return undefined;
      return displacement === 0 ? straight : { ...straight, displacement };
    }
    const found: number | null = solve(retreated, true);
    if (found === null) return { success: true, value: undefined };
    // The prepared crouch, read where each goal arrives, keeps it within the
    // arm.
    const fitted: ReturnType<typeof prepareHumanTrunkCrouchCandidate<string>> =
      prepareHumanTrunkCrouchCandidate(
        context,
        { ...window, depth: found, pitch: 0 },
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
