import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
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
import type { IHumanTrunkCrouchRoom } from "../trunk-crouch/IHumanTrunkCrouchRoom";
import { prepareHumanTrunkCrouchCandidate } from "../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchLowering } from "../trunk-crouch/prepareHumanTrunkCrouchLowering";
import { prepareHumanTrunkCrouchRetreat } from "../trunk-crouch/prepareHumanTrunkCrouchRetreat";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkReachLower } from "../trunk-pose/prepareHumanTrunkReachLower";
import type { IGap } from "./IGap";
import type { IReachMiss } from "./IReachMiss";
import { reachesLowered } from "./reachesLowered";

/**
 * The passes the retreated lowering may take to settle. Each sinks the hips
 * by the straight lowering the shoulder still needs, and the retreat that
 * deeper crouch takes carries the shoulder back by less than that closes, or
 * no depth brings the goal within the arm.
 */
const PASSES: number = 32;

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
 * back as well as down, so the drop is read on that crouch itself: the drop
 * found so far grows by the lowering the upright rung reads
 * (`prepareHumanTrunkReachLower`) from the retreated crouch's shoulder, until
 * the growth is below the film's refinement. Each pass's crouch must keep
 * every planted leg's hip and knee within their ranges at every key, where the
 * retreat leaves the ankle within its own. The crouch it gives is then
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
    const weightOf: (t: number) => number = prepareInfluenceKeyWeight(influence);
    function crouched(drop: number): IHumanTrunkPoseCrouchFit {
      return prepareHumanTrunkPoseCrouch(
        { body, standing, depth: drop, pitch: 0, back: 0, legs },
        null,
      );
    }
    // The crouch `drop` deep with the hips retreated as far as its keys need;
    // none where no retreat keeps an ankle within its range.
    function retreated(drop: number): IHumanTrunkPoseCrouchFit | undefined {
      const straight: IHumanTrunkPoseCrouchFit = crouched(drop);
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
      return displacement === 0
        ? straight
        : prepareHumanTrunkPoseCrouch(
            { body, standing, depth: drop, pitch: 0, back: displacement, legs },
            null,
          );
    }
    let drop: number = 0;
    let found: number | undefined;
    for (let pass: number = 0; pass < PASSES && found === undefined; pass++) {
      const fit: IHumanTrunkPoseCrouchFit | undefined = retreated(drop);
      if (fit === undefined) return { success: true, value: undefined };
      const lowered: ReturnType<typeof prepareHumanTrunkCrouchLowering> =
        prepareHumanTrunkCrouchLowering(influence, fit);
      for (const key of keys) {
        const room: IHumanTrunkCrouchRoom | undefined = roomOf(
          lowered(key.beneath, key.time),
          fit.feet,
        );
        if (room !== undefined && room.drop < -AutoMovieCoreFilmTolerance.REFINEMENT)
          return { success: true, value: undefined };
      }
      let more: number = 0;
      for (const miss of misses) {
        const posture: IAutoMovieMotionHumanPosture = lowered(miss.posture, miss.baseTime);
        const { root: shoulder, distance }: IAutoMovieMotionHumanReach.ICheck =
          check(posture, miss.gap.target);
        if (distance <= miss.gap.reach) continue;
        const gap: IGap = { ...miss.gap, shoulder, pivot: posture.root };
        const needed: number | null =
          gap.target.y > gap.shoulder.y
            ? null
            : prepareHumanTrunkReachLower(gap.reach)(gap);
        if (needed === null) return { success: true, value: undefined };
        more = Math.max(more, needed);
      }
      if (more <= AutoMovieCoreFilmTolerance.REFINEMENT) found = drop + more;
      else drop += more;
    }
    if (found === undefined) return { success: true, value: undefined };
    // The prepared crouch, read where each goal arrives, keeps it within the
    // arm.
    const fitted: ReturnType<typeof prepareHumanTrunkCrouchCandidate<string>> =
      prepareHumanTrunkCrouchCandidate(context, { ...window, depth: found, pitch: 0 });
    if (!fitted.success || !reachesLowered(context, check, fitted.value.trunk, misses))
      return { success: true, value: undefined };
    return withContactWarnings({ success: true, value: fitted.value }, fitted);
  };
}
