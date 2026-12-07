import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareCarryAdmission } from "./prepareCarryAdmission";

describe("prepareCarryAdmission", () => {
  const pose: IAutoMoviePose = { skeleton: "human", root: null, joints: [] };
  let position!: IAutoMovieVector3;
  let admit!: ReturnType<typeof prepareCarryAdmission>;
  beforeAll(async () => {
    const body = await humanFixtureBody("m-average");
    const bones = preparePoseBones(body, ["chest", "leftHand"])(pose);
    const chest = bones[AutoMovieEngineBoneIndex.chest]!;
    // The left hand where the pose leaves it, in the chest's frame.
    position = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(chest.worldRotation),
      AutoMovieEngineVector3.subtract(
        bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        chest.worldPosition,
      ),
    );
    admit = prepareCarryAdmission(body, [
      { side: "left", carry: { frame: "chest" } },
      { side: "right" },
    ]);
  });

  test("admits a hand at its carried place", () => {
    admit("left", { frame: "chest", position }, pose);
  });

  test("admits a hand off its place by less than the arm's tolerance", () => {
    const off = (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000) * 0.5;
    admit("left", { frame: "chest", position: { ...position, x: position.x + off } }, pose);
  });

  test("refuses a hand off its place by more than the arm's tolerance", () => {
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
