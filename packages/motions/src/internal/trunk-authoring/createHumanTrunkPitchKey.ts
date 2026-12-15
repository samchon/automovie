import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";

/** Read an entry-relative pitch key for a support fit. */
export function createHumanTrunkPitchKey(
  context: IAutoMovieMotionHumanActionContext,
  props?: AutoMovieMotionHumanTrunk.IPitchKey,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const { joints, pitch, roll }: IAutoMovieMotionHumanPosture =
    context.entry.posture;
  return {
    joints,
    pitch:
      props === undefined
        ? pitch
        : pitch + (props.direction === "backward" ? -props.degrees : props.degrees),
    roll,
    yaw: 0,
    lift: 0,
  };
}
