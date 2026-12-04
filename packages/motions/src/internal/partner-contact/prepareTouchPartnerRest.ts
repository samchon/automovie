import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/**
 * Place the partner's audited segments and partition them for a resting hand.
 * Classify after the caller admits the hand's contact, reusing the posed bones.
 */
export function prepareTouchPartnerRest(
  partner: IAutoMovieMotionHumanBody,
  segments: readonly AutoMovieHumanoidBone[],
  region: AutoMovieHumanoidRegion | readonly AutoMovieHumanoidRegion[],
  hand: number,
): (bones: IAutoMovieResolvedBones) => () => {
  clear: IAutoMovieMotionHumanColliders.IPlaced[];
  rests: IAutoMovieMotionHumanColliders.IPlaced[];
} {
  const regions = typeof region === "string" ? [region] : region;
  const readers = regions.map((region) =>
    prepareTouchRest(partner, region, hand),
  );
  const place = prepareHumanCollidersPlaced(partner, segments, (segment) => {
    const index = AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
    return readers.some(({ neighbors }) => neighbors[index])
      ? segment.shapes.map((shape) =>
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
        )
      : undefined;
  });
  return (bones) => {
    const placed = place(bones);
    const lies = readers.map((read) => read.at(bones));
    return () => {
      const clear: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      const rests: IAutoMovieMotionHumanColliders.IPlaced[] = [];
      for (const { prepared, ...segment } of placed)
        (lies.some((read) => read(segment, prepared)) ? rests : clear).push(segment);
      return { clear, rests };
    };
  };
}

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
 * Returns: The neutral neighbors and the reader of their resting sites.
 */
function prepareTouchRest(
  partner: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
  hand: number,
) {
  const surface:
    | (typeof partner.surfaces.regions)[AutoMovieHumanoidRegion]
    | undefined = partner.surfaces.regions[region];
  const bone: AutoMovieHumanoidBone | undefined = surface?.bone;
  const neighbors: (boolean | undefined)[] = [];
  if (bone !== undefined) {
    const parent = readHumanBone(partner, bone)?.parent;
    for (const one of partner.skeleton.bones)
      if (one.parent === bone || one.bone === parent)
        neighbors[AutoMovieEngineBoneIndex[one.bone as AutoMovieHumanoidBone]] = true;
  }
  const index: number | undefined =
    bone === undefined ? undefined : AutoMovieEngineBoneIndex[bone];
  function at(bones: IAutoMovieResolvedBones) {
    const carrier: IAutoMovieResolvedBone | undefined =
      index === undefined ? undefined : bones[index];
    const at: IAutoMovieVector3 | undefined =
      carrier === undefined || surface === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            carrier.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              carrier.worldRotation,
              surface.point,
            ),
          );
    return (
      segment: IAutoMovieMotionHumanColliders.IPlaced,
      shapes: readonly ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance>[] | undefined,
    ): boolean => {
      if (segment.bone === bone) return true;
      if (at === undefined || !neighbors[AutoMovieEngineBoneIndex[segment.bone]])
        return false;
      return shapes?.some((query) => query(segment.pose)(at, at) <= hand) === true;
    };
  }
  return { neighbors, at };
}
