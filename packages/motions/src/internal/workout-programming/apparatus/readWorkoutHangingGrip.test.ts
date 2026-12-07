import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { exerciseKeyPosed } from "../../exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyAt } from "../../exercise-keys/prepareExerciseKeyAt";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { WORKOUT_HANGING_ELBOW_ANGLE } from "./WORKOUT_HANGING_ELBOW_ANGLE";
import { WORKOUT_HANGING_FREE_GRIP_RATIO } from "./WORKOUT_HANGING_FREE_GRIP_RATIO";
import { WORKOUT_HANGING_SHOULDER_ANGLE } from "./WORKOUT_HANGING_SHOULDER_ANGLE";
import { readWorkoutHangingGrip } from "./readWorkoutHangingGrip";

describe("readWorkoutHangingGrip", async () => {
  const body = await humanFixtureBody("m-average");

  test("bisects overhead shoulder abduction to match WORKOUT_HANGING_FREE_GRIP_RATIO of shoulder width", () => {
    const raise: number = readWorkoutHangingGrip(body);
    assert.ok(raise > -30 && raise < 0, `raise=${raise}`);

    const readBones = preparePoseBones(body);
    const resolve = prepareResolveHumanPosture(body);
    const keyed = prepareExerciseKeyFrom(body);
    const left = prepareExerciseKeyAt(body, "gripLeft");
    const right = prepareExerciseKeyAt(body, "gripRight");
    const bones = readBones(
      resolve(
        exerciseKeyPosed(
          keyed({}, { shoulder: WORKOUT_HANGING_SHOULDER_ANGLE, raise, elbow: WORKOUT_HANGING_ELBOW_ANGLE }),
          0,
        ),
      ).pose,
    );
    const hands: number = AutoMovieEngineVector3.distance(left(bones), right(bones));
    const shoulders: number = AutoMovieEngineVector3.distance(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    );
    assert.ok(Math.abs(hands / shoulders - WORKOUT_HANGING_FREE_GRIP_RATIO) < 0.02);
  });
});
