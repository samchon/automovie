import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";

/*
 * Test the available vertical leg travel above the two original ankle plants.
 * Parameter body: The measured leg lengths and knee domains.
 * Parameter stance: The original ankle positions.
 * Returns: Whether both hips of a candidate trunk remain above reachable
 * planted ankles for the required downward travel in metres.
 */
export function prepareKissCanLower(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanRise.Stance,
): (keyed: IAutoMovieMotionHumanPosture, sink: number) => boolean {
  const resolve = prepareResolveHumanTrunk(body, [
    "leftUpperLeg",
    "rightUpperLeg",
  ]);
  const short = prepareHumanPostureShort(body);
  function prepareSide(
    side: AutoMovieHumanSide,
  ): (hips: ReturnType<typeof resolve>, sink: number) => boolean {
    const name: AutoMovieHumanoidBone =
      side === "left" ? "leftLowerLeg" : "rightLowerLeg";
    const range = AutoMovieEngineKinematics.getConstraint(
      name,
      readHumanBone(body, name)?.constraint ?? null,
    )?.flexion;
    if (range === null || range === undefined) return (): boolean => false;
    const index: number = side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg;
    const ankle: IAutoMovieVector3 = stance[side].ankle;
    const slack = short(range.max);
    return (hips: ReturnType<typeof resolve>, sink: number): boolean => {
      const hip: IAutoMovieVector3 = hips[index]!.worldPosition;
      const travel: number = slack(hip, ankle);
      return hip.y - sink >= ankle.y && sink <= travel;
    };
  }
  const left = prepareSide("left");
  const right = prepareSide("right");
  return (keyed: IAutoMovieMotionHumanPosture, sink: number): boolean => {
    const hips = resolve(keyed, keyed.joints);
    return left(hips, sink) && right(hips, sink);
  };
}
