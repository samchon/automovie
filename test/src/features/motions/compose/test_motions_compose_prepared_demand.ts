import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAimTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanRootTrack";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * A prepared read keeps the earlier tracks a demanded aim depends on and
 * includes the final key of a track that reaches the motion's end.
 *
 * Scenarios:
 *
 * 1. An aim writes the spine and head. An arm-only read matches the spine of
 *    the whole pose with a neck rotation laid before the aim. A later head
 *    aim's separate input can be omitted from the arm-only read.
 * 2. Adjacent root tracks meet at half a second. Exactly the second owns the
 *    seam, its final key is read at one second, and a zero-width track at one
 *    second writes nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the aim dependencies and the exact track boundaries pinned by the case.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public prepared evaluator with explicit root, joint and live aim tracks and reordered sample seconds.
 * @evidence contracts/development/testing.md#independent-expectations The whole pose is the reference for the requested spine dependency, and a separate read without the neck track demonstrates that the neck affects the aim. The seam and final positions are values of authored keys.
 */
export async function test_motions_compose_prepared_demand(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const { posture, pose } = motionActionContext(body, {}).entry;
  const head = body.poseResolution.resolveMap(
    pose,
  )[AutoMovieEngineBoneIndex.head]!
    .worldPosition;
  const rotation = AutoMovieEngineQuaternion.identity();
  const zero = { x: 0, y: 0, z: 0 };
  const target: IAutoMovieMotionFrameSample = {
    transform: {
      position: { x: head.x + 0.5, y: head.y, z: head.z + 2 },
      rotation,
    },
    velocity: zero,
    angularVelocity: zero,
    acceleration: zero,
  };
  const neck = prepareHumanJointTrack({
    start: 0,
    end: 1,
    bone: "neck",
    blend: "replace",
    angles: [{ type: "stop", time: 0, value: { x: 16, y: 0, z: 0 } }],
  });
  const aim = {
    ...prepareHumanAimTrack({
      start: 0,
      end: 1,
      input: "aim",
      bones: ["spine", "head"],
      weights: [0.5, 1],
      axis: { x: 0, y: 0, z: 1 },
    }),
    source: 0,
  };
  const later = {
    ...prepareHumanAimTrack({
      start: 0,
      end: 1,
      input: "look",
      bones: ["head"],
      weights: [1],
      axis: { x: 0, y: 0, z: 1 },
    }),
    source: 1,
  };
  const motion: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([neck, aim, later]),
    inputs: [
      { name: "aim", target: { type: "world", transform: target.transform } },
      { name: "look", target: { type: "world", transform: target.transform } },
    ],
  };
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const withoutNeck = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...motion,
    tracks: [aim, later],
  });
  const spine = read(0.4, [target, target], undefined, posture).joints.spine!;
  const neutral = withoutNeck(
    0.4,
    [target, target],
    undefined,
    posture,
  ).joints.spine!;
  TestValidator.predicate(
    "turning the neck first changes the spine's share of the aim",
    spine.some((angle: number, i: number): boolean =>
      !nclose(angle, neutral[i]!, 1e-3),
    ),
  );
  for (const time of [0.8, 0.1, 0.4, 0.8]) {
    const partial = read(time, [target], ["leftArm"], posture).joints.spine;
    TestValidator.predicate(
      `arm projection keeps the spine aim and its earlier neck at ${time} s`,
      partial !== undefined && partial.every((angle: number, i: number): boolean =>
        nclose(angle, spine[i]!, 1e-9),
      ),
    );
  }

  function root(start: number, end: number, from: number, to: number): IAutoMovieMotionHumanPreparedRoot {
    return prepareHumanRootTrack({
      start,
      end,
      position: [
        { type: "stop", time: start, value: { ...zero, x: from } },
        ...(start === end ? [] : [
          { type: "stop" as const, time: end, value: { ...zero, x: to } },
        ]),
      ],
      rotation: [{ type: "stop", time: start, value: rotation }],
    });
  }
  const place = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    preparedMotion.of([
      root(0.5, 1, 2, 4),
      root(0, 0.5, 1, 1),
      root(1, 1, 99, 99),
    ]),
  );
  for (const [t, x] of [[1, 4], [0.499, 1], [0.5, 2], [1, 4]] as const)
    TestValidator.predicate(
      `root at ${t} s is ${x} m`,
      nclose(place(t, [], ["root"]).root.x, x, 1e-9),
    );
}
