import type {
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { downAndUp } from "./downAndUp";
import { exerciseRepetitions } from "./exerciseRepetitions";
import { footPlaces } from "./footPlaces";

/**
 * The bottom of a squat: thighs 60, 45 or 0 degrees above the horizontal, the
 * shanks leaning 15, 25 or 35 degrees and the trunk 15, 25 or 40, the arms level
 * ahead (provisional, ACSM's Guidelines, 11th ed.).
 */
const BOTTOM: Record<
  IAutoMovieMotionHumanExercise.Depth,
  IAutoMovieMotionHumanExerciseKey.IShape
> = {
  quarter: {
    trunk: { pitch: 15, neck: -7.5 },
    both: { hip: 45, knee: 45, ankle: 15, shoulder: 105, raise: 5, elbow: 5 },
  },
  half: {
    trunk: { pitch: 25, neck: -12.5 },
    both: { hip: 70, knee: 70, ankle: 25, shoulder: 115, raise: 5, elbow: 5 },
  },
  parallel: {
    trunk: { pitch: 40, neck: -20 },
    both: { hip: 130, knee: 125, ankle: 35, shoulder: 130, raise: 5, elbow: 5 },
  },
};

/** Lower over both planted feet and rise. */
export function squatBout(props: IExerciseBoutProps): IExerciseBout {
  const { depth = "parallel" }: IExerciseBoutProps = props;
  return {
    ...exerciseRepetitions(
      props,
      downAndUp(props, () => BOTTOM[depth], { both: { raise: 5, elbow: 5 } }),
    ),
    contacts: [...footPlaces("left", []), ...footPlaces("right", [])],
    balance: "free",
  };
}
