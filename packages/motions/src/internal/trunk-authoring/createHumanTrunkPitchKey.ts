import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";

/**
 * Read an entry-relative pitch key for a support fit.
 *
 * The key keeps the entry's joints and roll, and leaves yaw and lift
 * unchanged. Positive angles pitch the trunk forward or backward as stated.
 *
 * @param context The entry posture the key is relative to.
 * @param props The pitch direction and angle in degrees, or the entry key.
 * @returns The preferred pose before the supporting contacts are fitted.
 */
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
