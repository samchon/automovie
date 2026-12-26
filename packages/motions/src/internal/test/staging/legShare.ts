import type { AutoMovieBodySide, IAutoMovieRigidTransform } from "@automovie/interface";

import { distanceOf } from "./distanceOf";

/** How far a leg of a person is stretched: the way from hip to ankle as a share of both its bones. 1 is a straight leg. */
export function legShare(pose: (part: string | null) => IAutoMovieRigidTransform, side: AutoMovieBodySide): number {
  const [hip, knee, ankle] = ["UpperLeg", "LowerLeg", "Foot"].map((bone) => pose(`${side}${bone}`).position);
  return distanceOf(hip!, ankle!) / (distanceOf(hip!, knee!) + distanceOf(knee!, ankle!));
}
