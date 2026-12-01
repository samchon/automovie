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
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { humanPostureShort } from "../../posture/internal/humanPostureShort";

/*
 * Test the available vertical leg travel above the two original ankle plants.
 * Parameter body: The measured leg lengths and knee domains.
 * Parameter keyed: The candidate trunk before the additional downward shift.
 * Parameter stance: The original ankle positions.
 * Returns: For the required downward travel in metres, whether both hips remain
 * above reachable planted ankles.
 */
export function prepareKissCanLower(
  body: IAutoMovieMotionHumanBody,
  keyed: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanRise.Stance,
): (sink: number) => boolean {
  const hips: ReturnType<typeof resolveHumanTrunk> = resolveHumanTrunk(
    body,
    keyed,
    keyed.joints,
    ["leftUpperLeg", "rightUpperLeg"],
  );
  const sides: readonly ISlack[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): ISlack => {
      const name: AutoMovieHumanoidBone = `${side}LowerLeg`;
      const range = AutoMovieEngineKinematics.getConstraint(
        name,
        readHumanBone(body, name)?.constraint ?? null,
      )?.flexion;
      if (range === null || range === undefined) return null;
      const hip: IAutoMovieVector3 = hips[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      const ankle: IAutoMovieVector3 = stance[side].ankle;
      return {
        hip,
        ankle,
        slack: humanPostureShort(body, hip, ankle, range.max),
      };
    },
  );
  return (sink: number): boolean =>
    sides.every(
      (one: ISlack): boolean =>
        one !== null && one.hip.y - sink >= one.ankle.y && sink <= one.slack,
    );
}

/*
 * One leg's hip, its planted ankle and the descent its knee allows; none where
 * the rig has no knee range.
 */
type ISlack = {
  hip: IAutoMovieVector3;
  ankle: IAutoMovieVector3;
  slack: number;
} | null;
