import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { exerciseKeyPosed } from "../../exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyAt } from "../../exercise-keys/prepareExerciseKeyAt";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { WORKOUT_HANGING_ELBOW_ANGLE } from "./WORKOUT_HANGING_ELBOW_ANGLE";
import { WORKOUT_HANGING_FREE_GRIP_RATIO } from "./WORKOUT_HANGING_FREE_GRIP_RATIO";
import { WORKOUT_HANGING_SEARCH_RESOLUTION } from "./WORKOUT_HANGING_SEARCH_RESOLUTION";
import { WORKOUT_HANGING_SHOULDER_ANGLE } from "./WORKOUT_HANGING_SHOULDER_ANGLE";

/**
 * Read the shoulder abduction that admits the free hanging grip.
 *
 * Shoulder flexion and abduction are in degrees. With the arms overhead,
 * positive abduction crosses the hands. Bisect from -30 to 0 degrees using
 * the spacing of the grip sockets.
 */
export function readWorkoutHangingGrip(
  body: IAutoMovieMotionHumanBody,
  shoulder: number = WORKOUT_HANGING_SHOULDER_ANGLE,
): number {
  const wide: (raise: number) => boolean = prepareWide(body, shoulder);
  let lo: number = -30;
  let hi: number = 0;
  while (hi - lo > WORKOUT_HANGING_SEARCH_RESOLUTION) {
    const mid: number = (lo + hi) / 2;
    if (wide(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Prepare whether the grips stand wider than the free grip at an abduction.
 * Parameter body: The body.
 * Parameter shoulder: The shoulders' flexion, degrees.
 * Returns: The reader of whether the grips are wider, by the abduction,
 * degrees.
 */
function prepareWide(
  body: IAutoMovieMotionHumanBody,
  shoulder: number,
): (raise: number) => boolean {
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  const left: ReturnType<typeof prepareExerciseKeyAt> =
    prepareExerciseKeyAt(body, "gripLeft");
  const right: ReturnType<typeof prepareExerciseKeyAt> =
    prepareExerciseKeyAt(body, "gripRight");
  return (raise: number): boolean => {
    const bones: IAutoMovieResolvedBones = readBones(
      resolve(
        exerciseKeyPosed(keyed({}, { shoulder, raise, elbow: WORKOUT_HANGING_ELBOW_ANGLE }), 0),
      ).pose,
    );
    const hands: number = AutoMovieEngineVector3.distance(
      left(bones),
      right(bones),
    );
    const shoulders: number = AutoMovieEngineVector3.distance(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    );
    return hands > WORKOUT_HANGING_FREE_GRIP_RATIO * shoulders;
  };
}
