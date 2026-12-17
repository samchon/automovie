import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandFeet } from "../foot-support/prepareStandFeet";
import { prepareWriteStandFeet } from "../foot-support/prepareWriteStandFeet";
import { prepareRoot } from "../seated-placement/seated/prepareRoot";
import { prepareSocket } from "../seated-placement/seated/prepareSocket";
import type { ISeatedAnkleCrossRoll } from "./ISeatedAnkleCrossRoll";

/**
 * A slumped sitter can roll the pelvis back under the flexed spine before
 * lifting a leg. Stop when the trunk is upright, keeping the seat socket
 * and both entered feet fixed. A backrest owns its own inclination.
 */
export function prepareSeatedAnkleCrossRoll(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
): ISeatedAnkleCrossRoll | undefined {
  if (entry.base.kind !== "seated" || entry.base.seat?.back !== undefined)
    return undefined;
  const { posture }: IAutoMovieMotionHumanEntryState = entry;
  function flexion(bone: "spine" | "chest"): number {
    return (posture.joints[bone]?.[0] ??
      0) -
      (body.upright.joints[bone]?.[0] ??
      0);
  }
  const incline: number = posture.pitch + flexion("spine") + flexion("chest");
  if (posture.pitch >= 0 || incline <= 0) return undefined;
  const seat: IAutoMovieVector3 = prepareSocket(body)(posture);
  const root: ReturnType<typeof prepareRoot> = prepareRoot(body);
  const feet: ReturnType<ReturnType<typeof prepareWriteStandFeet>> =
    prepareWriteStandFeet(body)(prepareStandFeet(body)(entry, posture.yaw));
  function read(share: number): IAutoMovieMotionHumanPosture {
    const pitch: number = posture.pitch - incline * share;
    const at: IAutoMovieVector3 = root(seat, {
      yaw: posture.yaw,
      pitch,
      roll: posture.roll,
    });
    return feet({ ...posture, pitch, root: at }, 0);
  }
  const settled: IAutoMovieMotionHumanPosture = read(1);
  const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    prepareResolveHumanPosture(body)(settled);
  if (resolved.admission?.success === false) return undefined;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    resolved.pose,
  );
  for (const side of ["left", "right"] as const)
    if (AutoMovieCoreVector3.distance(
      bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition,
      entry.feet[side].ankle,
    ) > AutoMovieCoreFilmTolerance.REFINEMENT) return undefined;
  return { settled: { ...entry, posture: settled, pose: resolved.pose }, read };
}
