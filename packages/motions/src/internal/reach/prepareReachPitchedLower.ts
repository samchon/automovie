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

import { SCAN } from "../bend-lowering/SCAN";
import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { prepareHumanTrunkInfluence } from "../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStanceKeys } from "../trunk-authoring/prepareHumanTrunkStanceKeys";
import { prepareInfluenceKeyWeight } from "../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkCrouchRoom } from "../trunk-crouch/IHumanTrunkCrouchRoom";
import { prepareHumanTrunkCrouchCandidate } from "../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchLowering } from "../trunk-crouch/prepareHumanTrunkCrouchLowering";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { humanTrunkPoseKneeInclineReach } from "../trunk-pose/humanTrunkPoseKneeInclineReach";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkReachLower } from "../trunk-pose/prepareHumanTrunkReachLower";
import type { IGap } from "./IGap";
import type { IPitchedLower } from "./IPitchedLower";
import type { IReachMiss } from "./IReachMiss";
import { reachesLowered } from "./reachesLowered";

/**
 * The passes a lowering may take to settle; each closes all but a small part
 * of the shoulder's remaining gap, which the inclination's own hip motion
 * leaves.
 */
const PASSES: number = 8;

/**
 * The least inclination that lets the upright lowering of a reach fit over
 * the planted feet, for a ladder that names both a lowering and a lean once
 * the upright lowering is deeper than those feet allow.
 *
 * Inclining the trunk carries the shoulder forward and down, so the hips need
 * sink less. At each inclination the drop is read on the crouch itself
 * (`prepareHumanTrunkCrouchLowering`): the drop found so far grows by the
 * lowering the upright rung reads (`prepareHumanTrunkReachLower`) from that
 * crouch's shoulder, until the growth is below the film's refinement, since
 * the inclination moves the hips by an amount the depth changes. It fits when
 * every planted leg's hip, knee and ankle leave the hips that much room
 * straight down (`prepareHumanTrunkCrouchRoom`) where each goal arrives and,
 * at each key's share of it, over the stance beneath every key the crouch is
 * admitted on. The
 * inclination is shared by the pelvis and the spine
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
 * drop, metres, and the inclination, degrees; none when no inclination fits.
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
) => IAutoMovieResult<Pick<IPitchedLower, "drop" | "pitch"> | undefined, IAutoMovieMotionError, null> {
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
    const weightOf: (t: number) => number = prepareInfluenceKeyWeight(influence);
    // The drop that brings every goal within the arm below the trunk inclined
    // by `pitch`, if every planted leg leaves the hips that much room at every
    // key, at the key's share of it; null where none fits. The inclination
    // moves the hips as well as the shoulder, and by an amount the depth
    // changes, so each pass reads the crouch itself at the drop found so far
    // and sinks it by the upright lowering its shoulder still needs, until
    // that is below the film's refinement.
    function lowering(pitch: number): number | null {
      let drop: number = 0;
      for (let pass: number = 0; pass < PASSES; pass++) {
        const fit: IHumanTrunkPoseCrouchFit = prepareHumanTrunkPoseCrouch(
          { body, standing, depth: drop, pitch, back: 0, legs },
          null,
        );
        const lowered: ReturnType<typeof prepareHumanTrunkCrouchLowering> =
          prepareHumanTrunkCrouchLowering(influence, fit);
        let more: number = 0;
        const arrived: IAutoMovieMotionHumanPosture[] = [];
        for (const miss of misses) {
          const posture: IAutoMovieMotionHumanPosture = lowered(miss.posture, miss.baseTime);
          arrived.push(posture);
          const { root: shoulder, distance }: IAutoMovieMotionHumanReach.ICheck =
            check(posture, miss.gap.target);
          if (distance <= miss.gap.reach) continue;
          const gap: IGap = { ...miss.gap, shoulder, pivot: posture.root };
          const needed: number | null =
            gap.target.y > gap.shoulder.y
              ? null
              : prepareHumanTrunkReachLower(gap.reach)(gap);
          if (needed === null) return null;
          more = Math.max(more, needed);
        }
        for (const posture of arrived) {
          const room: IHumanTrunkCrouchRoom | undefined = roomOf(posture, fit.feet);
          if (room !== undefined && more > room.drop) return null;
        }
        for (const key of keys) {
          const room: IHumanTrunkCrouchRoom | undefined = roomOf(
            lowered(key.beneath, key.time),
            fit.feet,
          );
          if (room !== undefined && more * weightOf(key.time) > room.drop) return null;
        }
        if (more <= AutoMovieCoreFilmTolerance.REFINEMENT) return drop + more;
        drop += more;
      }
      return null;
    }
    let hi: number = Math.min(SCAN, pitchLimit);
    let found: number | null = lowering(hi);
    while (found === null && hi < pitchLimit) {
      hi = Math.min(hi + SCAN, pitchLimit);
      found = lowering(hi);
    }
    if (found === null) return { success: true, value: undefined };
    let lo: number = hi - SCAN;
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
      prepareHumanTrunkCrouchCandidate(context, { ...window, depth: drop, pitch });
    if (!fitted.success || !reachesLowered(context, check, fitted.value.trunk, misses))
      return { success: true, value: undefined };
    return withContactWarnings({ success: true, value: { drop, pitch } }, fitted);
  };
}
