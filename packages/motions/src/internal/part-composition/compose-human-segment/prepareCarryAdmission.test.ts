import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMoviePose } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareCarryAdmission } from "./prepareCarryAdmission";

test("prepareCarryAdmission", async (t) => {
  const body = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = { skeleton: "human", root: null, joints: [] };
  const bones = preparePoseBones(body, ["chest", "leftHand"])(pose);
  const chest = bones[AutoMovieEngineBoneIndex.chest]!;
  // The left hand where the pose leaves it, in the chest's frame.
  const position = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(chest.worldRotation),
    AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      chest.worldPosition,
    ),
  );
  const admit = prepareCarryAdmission(body, [
    { side: "left", carry: { frame: "chest" } },
    { side: "right" },
  ]);

  await t.test("admits a hand at its carried place", () => {
    admit("left", { frame: "chest", position }, pose);
  });

  await t.test("admits a hand off its place by less than the arm's tolerance", () => {
    const off = (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000) * 0.5;
    admit("left", { frame: "chest", position: { ...position, x: position.x + off } }, pose);
  });

  await t.test("refuses a hand off its place by more than the arm's tolerance", () => {
    const off = (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000) * 3;
    assert.throws(
      () =>
        admit("left", { frame: "chest", position: { ...position, y: position.y - off } }, pose),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "carry" &&
        Math.abs((error.value as number) - HUMAN_ARM_TRAJECTORY_TOLERANCE * 3) < 1e-6,
    );
  });
});
