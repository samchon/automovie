import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import type { IFrame as IPrepareVaultArmFramesFrame } from "./prepare-vault-arm-frames/IFrame";
import { prepareArm } from "./prepare-vault-arm-frames/prepareArm";
import { prepareSample } from "./prepare-vault-arm-frames/prepareSample";

/**
 * Prepare the preceding support's arm frames across a fixed named vault. Keep
 * every published stance event as an exact interpolation knot. Sample two wrist
 * axes and reconstruct their basis to remain stable through turns.
 */
export function prepareVaultArmFrames(
  body: IAutoMovieMotionHumanBody,
  supported: IAutoMovieMotionHumanActionPlan,
): (t: number) => (side: AutoMovieHumanSide) => IPrepareVaultArmFramesFrame {
  const end: number = supported.end;
  const read: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end,
    marks: supported.events.map((event): number => event.time),
    sample: prepareSample(body, supported),
    step: HUMAN_ARM_TRAJECTORY_STEP,
    // The film's position resolution bounds the trajectory's fit to its frames.
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
    },
  });
  const left: ReturnType<typeof prepareArm> = prepareArm(0);
  const right: ReturnType<typeof prepareArm> = prepareArm(12);
  return (
    t: number,
  ): ((side: AutoMovieHumanSide) => IPrepareVaultArmFramesFrame) => {
    const sample: number[] = read(t);
    return (side: AutoMovieHumanSide): IPrepareVaultArmFramesFrame =>
      side === "left" ? left(sample) : right(sample);
  };
}
