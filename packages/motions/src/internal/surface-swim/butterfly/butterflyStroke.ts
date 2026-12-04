import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSwimStroke,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { BUTTERFLY_V50_SPEED } from "./BUTTERFLY_V50_SPEED";
import { KEYS } from "./KEYS";
import { PERIOD } from "../../../sport/internal/PERIOD";

/** Retarget the fixed bilateral keys to the supplied body. */
export function butterflyStroke(
  body: IAutoMovieMotionHumanBody,
  key: ReturnType<typeof prepareExerciseKeyFrom>,
): IAutoMovieMotionHumanSwimStroke.IStroke {
  return {
    supine: false,
    speed: BUTTERFLY_V50_SPEED,
    keys: KEYS.map(({ time, trunk, arm, leg }, index) => {
      const [pitch, spine, chest, neck] = trunk;
      const [shoulder, raise, twist, elbow] = arm;
      const [hip, knee, ankle] = leg;
      const left: IAutoMovieJointPose = body.projection.values(
        "leftFoot",
        ankle,
        null,
        null,
      );
      const right: IAutoMovieJointPose = body.projection.values(
        "rightFoot",
        ankle,
        null,
        null,
      );
      return [
        key(
          { pitch, spine: [spine, 0, 0], chest: [chest, 0, 0], neck },
          { shoulder, raise, twist, elbow, hip, knee },
          { ankle: left.flexion ?? 0 },
          { ankle: right.flexion ?? 0 },
        ),
        index === 0
          ? PERIOD - KEYS[KEYS.length - 1]!.time
          : time - KEYS[index - 1]!.time,
      ];
    }),
  };
}
