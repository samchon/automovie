import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { walk } from "../../compose/locomotion/walk";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanGait } from "./HumanGait";
import { walkWalking } from "../../compose/locomotion/walk";
import { MOTION_MANNER_PRESETS } from "../../compose/internal/motionManner";

/*
 * A mood's gait: the normal walk in the manner preset of the mood's name, a
 * tempo factor slowing the speed by itself (the Froude number by its square),
 * with the mood's lean.
 */
export function HumanGaitMood(
  name: MoodName,
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
): IAutoMovieMotionHumanWalkGait {
  const manner: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    MOTION_MANNER_PRESETS[name],
  );
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(
    walk.FROUDE.normal / (manner.tempo * manner.tempo),
  );
  return {
    ...walking,
    step: (froude: number): number => manner.step * walking.step(froude),
    arms: {
      shoulder: manner.swing * walking.arms.shoulder,
      elbow: walking.arms.elbow,
      swing: manner.swing * walking.arms.swing,
    },
    lean: HumanGait.MOODS[name],
  };
}

/*
 * The alternatives of `MoodName`'s site.
 */
type MoodName = "sad" | "proud";
