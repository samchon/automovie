import { AutoMovieCoreHingedArmSwivel } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HUMAN_ARM_PLANNED_STEP } from "../../arm-pose-planning/HUMAN_ARM_PLANNED_STEP";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareWrittenHumanSeeds } from "../../body-kinematics/prepareWrittenHumanSeeds";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";
import type { Fitted } from "./Fitted";
import { HUMAN_SWUNG_LEG_LEGS } from "./HUMAN_SWUNG_LEG_LEGS";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import type { IHumanSwungLegLegField } from "./IHumanSwungLegLegField";
import type { IHumanSwungLegSwing } from "./IHumanSwungLegSwing";
import { humanSwungLegAngles } from "./humanSwungLegAngles";
import { humanSwungLegBounds } from "./humanSwungLegBounds";
import { HUMAN_SWUNG_LEG_EDGE } from "./humanSwungLegWindow-operations/HUMAN_SWUNG_LEG_EDGE";
import { prepareHumanSwungLegLegField } from "./prepareHumanSwungLegLegField";

/**
 * The keys of a swing whose world trajectory leaves the leg's range. The swing is
 * fitted on the frame grid (`STEP`), its first frame cold and each later one
 * continuing the frame before, as a display continues a free leg; a frame
 * whose hip or knee lies within `EDGE` of a bound is pinned there. A swing
 * with a pinned frame is keyed from its first frame whose sole sockets all
 * stand higher than `HUMAN_FOOT_BEARING` above the lowest the foot left from
 * (the audit's own reading of a foot on the floor), or from the frame before
 * the first pinned one if that comes earlier, to the landing, and its keys
 * are the fits at its ends and at its middle: the start is the pose shown as
 * the foot comes off; the landing is fitted as the display fits it, its own
 * fit on a plant or a contact and the continued one otherwise; and the middle
 * is the nearest legal pose to the world trajectory.
 * Parameter body: The body.
 * Parameter side: The leg.
 * Parameter asked: The law's posture at a second, its leg on its world goal.
 * Parameter swing: The seconds the leg leaves and lands.
 * Returns: The keys, or null where no frame is pinned.
 */
export function humanSwungLegWindow(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  asked: (t: number) => IAutoMovieMotionHumanPosture,
  swing: IHumanSwungLegSwing,
): IHumanSwungLegKeys | null {
  const limb: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const written: ReturnType<typeof prepareWrittenHumanSeeds> =
    prepareWrittenHumanSeeds(body);
  const sockets: IAutoMovieMotionHumanBody["surfaces"]["sockets"] =
    body.surfaces.sockets;
  const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    side === "left"
      ? [sockets.heelLeft.bone, sockets.ballLeft.bone, sockets.toeLeft.bone]
      : [sockets.heelRight.bone, sockets.ballRight.bone, sockets.toeRight.bone],
  );
  const socketsOf: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  function fitted(
    posture: IAutoMovieMotionHumanPosture,
    seeds: Fitted,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    // Every limb continues the frame before's fit of it; on the first frame
    // the other limbs are placed at the swivels their written joints give
    // (`writtenHumanSeeds`) and the swung leg is fitted cold, so no frame
    // sweeps another limb's goal afresh.
    const near: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> =
      {};
    if (seeds === undefined) {
      const first: Partial<
        Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>
      > = written(posture);
      for (const [other, seed] of Object.entries(first) as [
        AutoMovieHumanLimb,
        IAutoMovieSwivelNear,
      ][])
        if (other !== limb) near[other] = seed;
    } else
      for (const [other, seed] of Object.entries(seeds) as [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ][])
        if (seed !== undefined && seed !== null)
          near[other] = {
            ...seed,
            tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          };
    return resolve(posture, { near });
  }
  // The hips and the knee, each axis's bounds, fixed by the leg.
  function atBound(
    value: number,
    { min: low, max: high }: IAutoMovieAngleRange,
    knee: boolean,
  ): boolean {
    // An immobile axis holds no range to leave, and a straight knee
    // is the leg at its reach, not past its range.
    if (high <= low) return false;
    return (value <= low + HUMAN_SWUNG_LEG_EDGE &&
      !knee) ||
      value >= high - HUMAN_SWUNG_LEG_EDGE;
  }
  const pins: ((joints: IHumanSwungLegJoints) => boolean)[] = [];
  for (const leg of HUMAN_SWUNG_LEG_LEGS[side]) {
    if (!leg.pinned) continue;
    const limits: ReturnType<typeof humanSwungLegBounds> = humanSwungLegBounds(
      body,
      leg.bone,
    );
    pins.push((joints: IHumanSwungLegJoints): boolean => {
      const angles: readonly [number, number, number] | undefined = joints[leg.bone];
      if (angles === undefined) return false;
      return (
        atBound(angles[0], limits(0, angles[0]), leg.knee) ||
        atBound(angles[1], limits(1, angles[0]), leg.knee) ||
        atBound(angles[2], limits(2, angles[0]), leg.knee)
      );
    });
  }
  function isPinned(joints: IHumanSwungLegJoints): boolean {
    for (const pinned of pins) if (pinned(joints)) return true;
    return false;
  }
  // Keep the last candidate for release until the first lift or pin.
  // A pin chooses its predecessor even if that same instant also lifts.
  // Continue the seeds through landing, but no later sole can change release.
  let seeds: Fitted = undefined;
  let floor: number | undefined;
  let pinned: boolean = false;
  let lifted: boolean = false;
  let start: number = swing[0];
  let from: IHumanSwungLegJoints | undefined;
  const end: number = swing[1];
  let landing: IAutoMovieMotionHumanPosture;
  let last: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
  for (let t: number = start;; t = Math.min(end, t + HUMAN_ARM_PLANNED_STEP)) {
    const posture: IAutoMovieMotionHumanPosture = asked(t);
    const fit: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      fitted(posture, seeds);
    seeds = fit.seeds;
    if (!pinned) {
      const joints: IHumanSwungLegJoints = humanSwungLegAngles(side, fit.pose);
      pinned = isPinned(joints);
      if (from === undefined || (!pinned && !lifted)) {
        start = t;
        from = joints;
        if (!pinned) {
          const low: number = Math.min(
            ...socketsOf(readBones(fit.pose)).map(
              (socket: IAutoMovieMotionHumanFoot.ISocket): number => socket.point.y,
            ),
          );
          floor ??= low;
          lifted = low - floor > HUMAN_FOOT_BEARING;
        }
      }
    }
    if (t >= end) {
      landing = posture;
      last = fit;
      break;
    }
  }
  if (!pinned || from === undefined || end <= start) return null;
  // A leg landing on a plant or a contact keeps its own fit there, as a
  // display shows it; a leg landing free continues its chain.
  const landed: IAutoMovieHumanLimbGoal | undefined = landing.limbs[limb];
  const planted: boolean =
    landed?.planted === true || landed?.contact !== undefined;
  // The middle and the landing fit the swung leg on its own, the other
  // limbs continuing their fits.
  const unswung: IHumanSwungLegLegField = prepareHumanSwungLegLegField(side);
  const middle: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    fitted(asked((start + end) / 2), unswung.unseed(seeds));
  return {
    start,
    end,
    from,
    apex: humanSwungLegAngles(side, middle.pose),
    to: humanSwungLegAngles(
      side,
      planted ? fitted(landing, unswung.unseed(middle.seeds)).pose : last.pose,
    ),
  };
}
