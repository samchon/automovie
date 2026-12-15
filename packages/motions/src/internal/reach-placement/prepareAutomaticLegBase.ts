import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanRootChange } from "../action-preparation/prepareHumanRootChange";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IReachDisc } from "./prepare-human-reach-leg-shift/IReachDisc";
import { nearestInDiscs } from "./prepare-human-reach-leg-shift/nearestInDiscs";
import { reachDisc } from "./prepare-human-reach-leg-shift/reachDisc";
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
  if (!context.beneath.some((part: IAutoMovieMotionHumanPreparedPart): boolean =>
    part.tracks.some((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb" && track.limb === `${standing}Leg` &&
      track.input === undefined && track.start <= start && track.end >= end,
    ),
  )) return undefined;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const moving: ReturnType<typeof readHumanLegLengths> = readHumanLegLengths(body, side);
  const reach: number = moving.thigh + share * moving.shank;
  const ankle: "leftFoot" | "rightFoot" = `${standing}Foot`;
  const hip: "leftUpperLeg" | "rightUpperLeg" = `${side}UpperLeg`;
  const planted: "leftUpperLeg" | "rightUpperLeg" = `${standing}UpperLeg`;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [hip, planted, ankle]);
  const original: IAutoMovieResolvedBones = resolve(assemble(base).pose);
  const root: IAutoMovieVector3 = original[AutoMovieCoreBoneIndex[hip]]!.worldPosition;
  if (AutoMovieCoreVector3.distance(root, mark) <= reach || reserve >= reach) return undefined;
  const support: IAutoMovieResolvedBone = original[AutoMovieCoreBoneIndex[ankle]]!;
  const lengths: ReturnType<typeof readHumanLegLengths> = readHumanLegLengths(body, standing);
  const fixed: IReachDisc | undefined = reachDisc(
    original[AutoMovieCoreBoneIndex[planted]]!.worldPosition,
    support.worldPosition,
    lengths.thigh + lengths.shank,
  );
  const target: IReachDisc | undefined = reachDisc(root, mark, reach - reserve);
  if (!fixed || !target) return undefined;
  const move: IAutoMovieVector3 | undefined = nearestInDiscs(target, fixed);
  if (move === undefined) return undefined;
  const changed: IAutoMovieMotionHumanPosture = {
    ...base, root: AutoMovieCoreVector3.add(base.root, move),
  };
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: prepareHumanRootChange([
      { type: "stop", time: start, beneath: base, changed: base },
      { type: "stop", time, beneath: base, changed },
      { type: "stop", time: end, beneath: base, changed: base },
    ], start, end),
  });
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({ ...context, beneath: [...context.beneath, part] });
  const shifted: ReturnType<typeof observe> = observe(time);
  if (!shifted.success) return undefined;
  const shown: IAutoMovieResolvedBones = resolve(assemble(shifted.value).pose);
  const foot: IAutoMovieResolvedBone = shown[AutoMovieCoreBoneIndex[ankle]]!;
  if (AutoMovieCoreVector3.distance(shown[AutoMovieCoreBoneIndex[hip]]!.worldPosition, mark) > reach ||
      AutoMovieCoreVector3.distance(foot.worldPosition, support.worldPosition) > AutoMovieCoreFilmTolerance.REFINEMENT ||
      AutoMovieCoreQuaternion.angle(foot.worldRotation, support.worldRotation) * 180 / Math.PI >
        AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE) return undefined;
  return { part, posture: shifted.value, observe };
}
