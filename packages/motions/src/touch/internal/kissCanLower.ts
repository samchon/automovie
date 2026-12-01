import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { humanPostureShort } from "../../posture/internal/humanPostureShort";

/*
 * Test the available vertical leg travel above the two original ankle plants.
 * Parameter body: The measured leg lengths and knee domains.
 * Parameter keyed: The candidate trunk before the additional downward shift.
 * Parameter stance: The original ankle positions.
 * Parameter sink: The required downward travel in metres.
 * Parameter resolution: The call's FK reader.
 * Returns: Whether both hips remain above reachable planted ankles.
 */
export function kissCanLower(
  body: IAutoMovieMotionHumanBody,
  keyed: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanRise.Stance,
  sink: number,
  resolution: IAutoMoviePoseResolution.Getter,
): boolean {
  const hips: ReturnType<typeof resolveHumanTrunk> = resolveHumanTrunk(
    body,
    keyed,
    keyed.joints,
    resolution,
    new Set<AutoMovieHumanoidBone>(["leftUpperLeg", "rightUpperLeg"]),
  );
  return (["left", "right"] as const).every(
    (side: AutoMovieHumanSide): boolean => {
      const name: AutoMovieHumanoidBone = `${side}LowerLeg`;
      const range = AutoMovieEngineKinematics.getConstraint(
        name,
        readHumanBone(body, name)?.constraint ?? null,
      )?.flexion;
      if (range === null || range === undefined) return false;
      const hip: IAutoMovieVector3 = hips.get(`${side}UpperLeg`)!.worldPosition;
      const ankle: IAutoMovieVector3 = stance[side].ankle;
      const slack: number = humanPostureShort(
        body,
        hip,
        ankle,
        range.max,
      );
      return hip.y - sink >= ankle.y && sink <= slack;
    },
  );
}
