import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { angle } from "./angle";
import { excursion } from "./excursion";
import { restTurn } from "./restTurn";

/**
 * A clavicle's allowed cone about the chest's outward lateral axis.
 */
export function clavicleCone(
  bone: IAutoMovieBone,
  tip: IAutoMovieVector3,
  side: number,
): number {
  const limit: IAutoMovieJointConstraint | undefined =
    bone.constraint ?? AutoMovieEngineDefaultHumanoidRom[bone.bone];
  if (limit === undefined || limit.swingTwist !== undefined) return Math.PI;
  const flex: number = excursion(limit.flexion);
  const abduct: number = excursion(limit.abduction);
  return Math.min(
    Math.PI,
    restTurn(bone) +
      angle((side * tip.x) / AutoMovieEngineVector3.length(tip)) +
      2 * angle(Math.cos(flex / 2) * Math.cos(abduct / 2)) +
      excursion(limit.twist),
  );
}
