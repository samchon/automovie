import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanRootChange } from "../action-preparation/prepareHumanRootChange";
import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { humanRangeConstraintOf } from "../reach-range/humanRangeConstraintOf";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IReachDisc } from "./prepare-human-reach-leg-shift/IReachDisc";
import { nearestInDiscs } from "./prepare-human-reach-leg-shift/nearestInDiscs";
import { reachDisc } from "./prepare-human-reach-leg-shift/reachDisc";
import { refineHumanLegBase } from "./prepare-human-reach-leg-shift/refineHumanLegBase";
import { readHumanLegLengths } from "./readHumanLegLengths";

/** Move an automatically placed root under a world-space pivot. Preserve the
 * pivot's existing track, whose displayed ankle differs from the entry ankle.
 * A failed placement leaves the original reach refusal in charge. */
export function prepareAutomaticLegBase(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  base: IAutoMovieMotionHumanPosture,
  mark: IAutoMovieVector3,
  share: number,
  reserve: number,
  start: number,
  time: number,
  end: number,
): {
  part: IAutoMovieMotionHumanPreparedPart;
  posture: IAutoMovieMotionHumanPosture;
  observe: ReturnType<typeof prepareHumanBeneathObservation>;
} | undefined {
  if (!("automaticLegBase" in context) || context.automaticLegBase !== side ||
      context.carrier !== undefined || !context.beneath?.length ||
      context.beneath.some((part: IAutoMovieMotionHumanPreparedPart): boolean => part.inputs.length !== 0))
    return undefined;
  const standing: AutoMovieHumanSide = side === "left" ? "right" : "left";
  let pivot: IAutoMovieMotionHumanPreparedLimb | undefined;
  for (const part of context.beneath)
    for (const track of part.tracks) {
      if (track.type !== "limb" || track.limb !== `${standing}Leg`) continue;
      if (pivot || track.input !== undefined || track.source !== undefined ||
          track.on !== undefined || track.start > start || track.end < end) return undefined;
      pivot = track;
    }
  if (pivot === undefined) return undefined;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const moving: ReturnType<typeof readHumanLegLengths> = readHumanLegLengths(
    body,
    side,
  );
  const reach: number = moving.thigh + share * moving.shank;
  const ankle: "leftFoot" | "rightFoot" = `${standing}Foot`;
  const hip: "leftUpperLeg" | "rightUpperLeg" = `${side}UpperLeg`;
  const planted: "leftUpperLeg" | "rightUpperLeg" = `${standing}UpperLeg`;
  const resolve: ReturnType<typeof prepareDirectPostureBones> =
    prepareDirectPostureBones(body, [hip, planted, ankle]);
  const original: IAutoMovieResolvedBones = resolve(base);
  const root: IAutoMovieVector3 = original[AutoMovieCoreBoneIndex[hip]]!.worldPosition;
  if (AutoMovieCoreVector3.distance(root, mark) <= reach || reserve >= reach)
    return undefined;
  const support: IAutoMovieResolvedBone = original[AutoMovieCoreBoneIndex[ankle]]!;
  const lengths: ReturnType<typeof readHumanLegLengths> = readHumanLegLengths(
    body,
    standing,
  );
  const fixed: IReachDisc | undefined = reachDisc(
    original[AutoMovieCoreBoneIndex[planted]]!.worldPosition,
    support.worldPosition,
    lengths.thigh + lengths.shank,
  );
  const target: IReachDisc | undefined = reachDisc(root, mark, reach - reserve);
  if (!fixed || !target) return undefined;
  const move: IAutoMovieVector3 | undefined = nearestInDiscs(target, fixed);
  if (move === undefined) return undefined;
  let changed: IAutoMovieMotionHumanPosture = {
    ...base,
    root: AutoMovieCoreVector3.add(base.root, move),
  };
  for (let attempt: number = 0; attempt < 2; ++attempt) {
    const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
      tracks: prepareHumanRootChange(
        [
          { type: "stop", time: start, beneath: base, changed: base },
          { type: "stop", time, beneath: base, changed },
          { type: "stop", time: end, beneath: base, changed: base },
        ],
        start,
        end,
      ),
    });
    const observe: ReturnType<typeof prepareHumanBeneathObservation> =
      prepareHumanBeneathObservation({
        ...context,
        beneath: [...context.beneath, part],
      });
    const shifted: ReturnType<typeof observe> = observe(time);
    if (!shifted.success) return undefined;
    const shown: IAutoMovieResolvedBones = resolve(shifted.value);
    const foot: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[ankle]]!;
    const placed: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex[hip]]!.worldPosition;
    if (AutoMovieCoreVector3.distance(placed, mark) > reach) return undefined;
    if (AutoMovieCoreVector3.distance(foot.worldPosition, support.worldPosition) <= AutoMovieCoreFilmTolerance.REFINEMENT &&
        AutoMovieCoreQuaternion.angle(foot.worldRotation, support.worldRotation) * 180 / Math.PI <=
          AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE) return { part, posture: shifted.value, observe };
    if (attempt !== 0 || pivot.weight !== undefined || pivot.mask !== undefined)
      return undefined;
    const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
      body,
      pivot,
    );
    function plantedFoot(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieResolvedBone {
      return resolve(lay(time, [], posture))[AutoMovieCoreBoneIndex[ankle]]!;
    }
    // Give a raised thigh room to flex before solving the other leg.
    // The angle from down to the mark plus the hip angle of the material
    // triangle bounds the required flexion. Keep the hip fixed as the
    // pelvis tips. The actual fit still checks all coupled joint limits.
    const constraint: IAutoMovieJointConstraint | null =
      humanRangeConstraintOf(body.bones[AutoMovieCoreBoneIndex[hip]]!);
    let excess: number = 0;
    if (constraint?.flexion && mark.y > placed.y) {
      const span: number = AutoMovieCoreVector3.distance(placed, mark);
      const cosine: number = (span ** 2 + moving.thigh ** 2 -
        (share *
        moving.shank) ** 2) /
        (2 * moving.thigh * span);
      const elevation: number = Math.asin(
        Math.min(1, (mark.y - placed.y) / span),
      );
      const angle: number = Math.acos(Math.min(1, Math.max(-1, cosine)));
      excess =
        Math.max(0, 90 + (elevation + angle) * 180 / Math.PI + base.pitch - constraint.flexion.max);
    }
    const refined: IAutoMovieMotionHumanPosture | undefined = refineHumanLegBase(
      changed,
      placed,
      mark,
      support,
      foot,
      plantedFoot,
      excess,
    );
    if (!refined) return undefined;
    changed = refined;
  }
  return undefined;
}
