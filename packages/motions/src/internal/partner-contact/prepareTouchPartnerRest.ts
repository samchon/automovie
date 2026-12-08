import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareTouchRest } from "./prepareTouchRest";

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
