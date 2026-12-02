import { readHumanBone } from "../../body/internal/readHumanBone";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanoidBone, AutoMovieHumanoidRegion, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3, IAutoMovieBone } from "@automovie/interface";

/*
 * Which of a partner's segments a hand laid on one of their regions rests on:
 * the region's segment, and a segment jointed to it (its skeleton parent or
 * child) where the hand can reach it from the region, some shape of it within a
 * hand's length of the region's point; a hand laid on a part meets the parts
 * jointed to it where they meet (a palm on the side of the neck under the jaw,
 * a grip on a forearm by the wrist). Every other segment is only in the arm's
 * way.
 * Parameter partner: The partner's body.
 * Parameter region: The region the hand is laid on.
 * Parameter hand: The performer's hand length, metres
 * (`IAutoMovieBodyMeasure.hand`).
 * Returns: At the partner's bones of a second, whether a placed segment is one
 * the hand rests on.
 */
export function touchHoldRests(
  partner: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
  hand: number,
): (
  bones: IAutoMovieResolvedBones,
) => (segment: IAutoMovieMotionHumanColliders.IPlaced) => boolean {
  const surface:
    | (typeof partner.surfaces.regions)[AutoMovieHumanoidRegion]
    | undefined = partner.surfaces.regions[region];
  const bone: AutoMovieHumanoidBone | undefined = surface?.bone;
  const jointed: readonly AutoMovieHumanoidBone[] =
    partner.skeleton.bones
      .filter(
        (one: IAutoMovieBone): boolean =>
          bone !== undefined &&
          (one.parent === bone ||
            readHumanBone(partner, bone)?.parent === one.bone),
      )
      .map((one: IAutoMovieBone): AutoMovieHumanoidBone => one.bone);
  const index: number | undefined =
    bone === undefined ? undefined : AutoMovieEngineBoneIndex[bone];
  return (
    bones: IAutoMovieResolvedBones,
  ) => {
    const carrier: IAutoMovieResolvedBone | undefined =
      index === undefined ? undefined : bones[index];
    const at: IAutoMovieVector3 | undefined =
      carrier === undefined || surface === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            carrier.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(carrier.worldRotation, surface.point),
          );
    return (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      segment.bone === bone ||
      (at !== undefined &&
        jointed.includes(segment.bone) &&
        segment.shapes.some(
          (
            shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
          ): boolean =>
            AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(segment.pose)(at, at) <= hand,
        ));
  };
}
