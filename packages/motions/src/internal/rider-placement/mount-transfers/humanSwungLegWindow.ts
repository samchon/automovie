import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { HUMAN_ARM_PLANNED_STEP } from "../../../compose/internal/HUMAN_ARM_PLANNED_STEP";
import { HUMAN_FOOT_BEARING } from "../../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanFootSockets } from "../../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareWrittenHumanSeeds } from "../../../posture/internal/prepareWrittenHumanSeeds";
import type { IHumanSwungLegSwing } from "./IHumanSwungLegSwing";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import type { Fitted } from "./Fitted";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import { humanSwungLegAngles } from "./humanSwungLegAngles";
import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";
import { HUMAN_SWUNG_LEG_LEGS } from "./HUMAN_SWUNG_LEG_LEGS";
import { humanSwungLegBounds } from "./humanSwungLegBounds";
import type { IHumanSwungLegLegField } from "./IHumanSwungLegLegField";
import { prepareHumanSwungLegLegField } from "./prepareHumanSwungLegLegField";

/*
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
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const socketsOf: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  // One frame's fit: the joints, the seeds the next frame continues and the
  // lowest of its sole sockets, world metres.
  const fitted = (
    t: number,
    seeds: Fitted,
  ): { joints: IHumanSwungLegJoints; seeds: Fitted; low: number } => {
    // Every limb continues the frame before's fit of it; on the first frame
    // the other limbs are placed at the swivels their written joints give
    // (`writtenHumanSeeds`) and the swung leg is fitted cold, so no frame
    // sweeps another limb's goal afresh.
    const posture: IAutoMovieMotionHumanPosture = asked(t);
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
            tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
          };
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(posture, { near });
    return {
      joints: humanSwungLegAngles(side, solved.pose),
      seeds: solved.seeds,
      low: Math.min(
        ...socketsOf(readBones(solved.pose)).map(
          (socket: IAutoMovieMotionHumanFoot.ISocket): number =>
            socket.point.y,
        ),
      ),
    };
  };
  const times: number[] = [];
  for (let t: number = swing[0]; t < swing[1]; t += HUMAN_ARM_PLANNED_STEP)
    times.push(t);
  times.push(swing[1]);
  // The hips and the knee, each axis's bounds, fixed by the leg.
  const pins: { leg: IHumanSwungLegLegBone; limits: readonly (readonly [number, number])[] }[] =
    HUMAN_SWUNG_LEG_LEGS[side]
      .filter((leg: IHumanSwungLegLegBone): boolean => leg.pinned)
      .map((leg: IHumanSwungLegLegBone) => ({
        leg,
        limits: [0, 1, 2].map(
          (axis: number): readonly [number, number] =>
            humanSwungLegBounds(body, leg.bone, axis),
        ),
      }));
  const atBound = (
    value: number | undefined,
    [low, high]: readonly [number, number],
    knee: boolean,
  ): boolean => {
    if (value === undefined) return false;
    // An immobile axis holds no range to leave, and a straight knee
    // is the leg at its reach, not past its range.
    if (high <= low) return false;
    return (value <= low + HUMAN_SWUNG_LEG_EDGE && !knee) || value >= high - HUMAN_SWUNG_LEG_EDGE;
  };
  const isPinned = (joints: IHumanSwungLegJoints): boolean =>
    pins.some(({ leg, limits }): boolean => {
      const angles: readonly [number, number, number] | undefined =
        joints[leg.bone];
      return (
        atBound(angles?.[0], limits[0]!, leg.knee) ||
        atBound(angles?.[1], limits[1]!, leg.knee) ||
        atBound(angles?.[2], limits[2]!, leg.knee)
      );
    });
  // The frames fit in order, each continuing the fit before it, and the
  // first frame pinned at a bound and the first lifted off the floor are
  // noted as they are fitted.
  let seeds: Fitted = undefined;
  const fits: IHumanSwungLegJoints[] = [];
  // The lowest sole socket of the first fitted frame, world metres.
  let floor: number = 0;
  let pinnedAt: number = -1;
  let lifted: number = -1;
  for (const [i, t] of times.entries()) {
    const fit = fitted(t, seeds);
    seeds = fit.seeds;
    fits.push(fit.joints);
    if (i === 0) floor = fit.low;
    if (pinnedAt < 0 && isPinned(fit.joints)) pinnedAt = i;
    if (lifted < 0 && fit.low - floor > HUMAN_FOOT_BEARING) lifted = i;
  }
  // A trajectory that leaves the range anywhere is keyed from the frame its
  // foot has lifted off the floor it left, every sole socket higher than
  // the audit reads on it (`HUMAN_FOOT_BEARING`), to the landing: a joint
  // curve from the leave itself would slide the sole still on the floor,
  // and a window opened later, where the trajectory first reaches the range,
  // would take its first key from a trajectory already bent the wrong way.
  if (pinnedAt < 0) return null;
  const open: number = Math.min(
    lifted < 0 ? pinnedAt : lifted,
    Math.max(0, pinnedAt - 1),
  );
  const start: number = times[open]!;
  const end: number = swing[1];
  if (end <= start) return null;
  // A leg landing on a plant or a contact keeps its own fit there, as a
  // display shows it; a leg landing free continues its chain.
  const landed: IAutoMovieHumanLimbGoal | undefined = asked(end).limbs[limb];
  const planted: boolean =
    landed?.planted === true || landed?.contact !== undefined;
  // The middle and the landing fit the swung leg on its own, the other
  // limbs continuing their fits.
  const unswung: IHumanSwungLegLegField = prepareHumanSwungLegLegField(side);
  const middle = fitted((start + end) / 2, unswung.unseed(seeds));
  return {
    start,
    end,
    from: fits[open]!,
    apex: middle.joints,
    to: planted
      ? fitted(end, unswung.unseed(middle.seeds)).joints
      : fits[fits.length - 1]!,
  };
}

/*
 * The frame grid a swing is scanned on, seconds: the display leg chain's
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */

/*
 * How near a bound a fitted angle reads as pinned there, degrees: a tenth of
 * a degree, ten times the range table's own tolerance (`AutoMovieEngineRomTolerance`), so a
 * fit projected onto a bound is caught.
 */
const HUMAN_SWUNG_LEG_EDGE: number = 10 * AutoMovieEngineRomTolerance;
