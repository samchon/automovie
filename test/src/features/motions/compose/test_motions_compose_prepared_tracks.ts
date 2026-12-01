import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAimTrack } from "../../../../../packages/motions/src/compose/prepared/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../../../../packages/motions/src/compose/prepared/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../../../../../packages/motions/src/compose/prepared/prepareHumanRootTrack";
import { nclose } from "../../internal/nclose";

/**
 * The root, joint and aim track builders hold their window, input and curves
 * as data, a weight curve only when weight keys are given.
 *
 * Scenarios:
 *
 * 1. A root in a partner's frame: its window, input, a quintic place along x
 *    and a held rotation.
 * 2. A joint added with a fading weight: the flexion quintic and the weight's
 *    quintic from 1 to 0.
 * 3. An aim over two bones keeps its chain and axis; weights whose last is not
 *    1 throw.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds each track from typed keys and reads its data.
 * @evidence contracts/development/testing.md#independent-expectations Minimum-jerk coefficients are expanded by hand.
 */
export function test_motions_compose_prepared_tracks(): void {
  // 1. A root.
  const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    from: 0,
    to: 1,
    input: "partner",
    position: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 2, y: 0, z: 0 } },
    ],
    rotation: [
      { type: "stop", time: 0, value: AutoMovieEngineQuaternion.identity() },
    ],
  });
  TestValidator.equals(
    "root",
    [root.type, root.from, root.to, root.input, root.weight],
    ["root", 0, 1, "partner", undefined],
  );
  close("root x", root.position.coefficients.slice(0, 6), [0, 0, 0, 20, -30, 12]);
  close("root rotation", root.rotation.coefficients, [0, 0, 0]);

  // 2. A joint fading out.
  const joint: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
    from: 0,
    to: 1,
    bone: "leftLowerArm",
    blend: "add",
    angles: [
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 30, y: 0, z: 0 } },
    ],
    weight: [
      { type: "stop", time: 0, value: 1 },
      { type: "stop", time: 1, value: 0 },
    ],
  });
  TestValidator.equals("joint", [joint.bone, joint.blend], ["leftLowerArm", "add"]);
  close("flexion", joint.angles.coefficients.slice(0, 6), [0, 0, 0, 300, -450, 180]);
  close("weight", joint.weight?.coefficients ?? [], [1, 0, 0, -10, 15, -6]);

  // 3. An aim.
  const aim: IAutoMovieMotionHumanPreparedAim = prepareHumanAimTrack({
    from: 0,
    to: 2,
    input: "partner",
    bones: ["neck", "head"],
    weights: [0.4, 1],
    axis: { x: 0, y: 0, z: 1 },
  });
  TestValidator.equals(
    "aim",
    [aim.type, aim.input, aim.bones, aim.weights],
    ["aim", "partner", ["neck", "head"], [0.4, 1]],
  );
  TestValidator.error("aim short", (): IAutoMovieMotionHumanPreparedAim =>
    prepareHumanAimTrack({
      from: 0,
      to: 2,
      input: "partner",
      bones: ["neck", "head"],
      weights: [0.4, 0.8],
      axis: { x: 0, y: 0, z: 1 },
    }),
  );
}

function close(
  title: string,
  actual: readonly number[],
  expected: readonly number[],
): void {
  TestValidator.predicate(
    title,
    actual.length === expected.length &&
      actual.every((v: number, i: number): boolean =>
        nclose(v, expected[i]!, 1e-9),
      ),
  );
}
