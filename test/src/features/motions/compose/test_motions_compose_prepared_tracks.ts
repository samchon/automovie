import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAimTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../../../../../packages/motions/src/internal/prepared-tracks/prepareHumanRootTrack";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { vclose } from "../../internal/vclose";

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
 * @evidence contracts/development/testing.md#behavioral-verification Builds each track from typed keys and reads the partner-relative root through the evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Minimum-jerk coefficients are expanded by hand.
 */
export async function test_motions_compose_prepared_tracks(): Promise<void> {
  // 1. A root.
  const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    start: 0,
    end: 1,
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
    [root.type, root.start, root.end, root.input, root.weight],
    ["root", 0, 1, "partner", undefined],
  );
  close(
    "root x",
    root.position.coefficients.slice(0, 6),
    [0, 0, 0, 20, -30, 12],
  );
  close("root rotation", root.rotation.coefficients, [0, 0, 0]);
  close("root rotation origin", root.rotation.origins ?? [], [0, 0, 0, 1]);

  const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const body = await humanFixtureBody("m-average");
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...preparedMotion.part({
      inputs: [{ name: "partner", target: { type: "root", entity: "partner" } }],
      tracks: [{ ...root, source: 0 }],
    }),
    end: 1,
    interrupts: {},
  });
  const zero = { x: 0, y: 0, z: 0 };
  const partner: IAutoMovieMotionFrameSample = {
    transform: { position: { x: 1, y: 0, z: 2 }, rotation: turn(90) },
    velocity: zero,
    angularVelocity: zero,
    acceleration: zero,
  };
  const quarter: IAutoMovieMotionHumanPosture = read(0.25, [partner]);
  const half: IAutoMovieMotionHumanPosture = read(0.5, [partner]);
  TestValidator.predicate(
    "the root travels along the partner's X axis while its heading is held",
    vclose(quarter.root, { x: 1, y: 0, z: 2 - 53 / 256 }) &&
      vclose(half.root, { x: 1, y: 0, z: 1 }) &&
      nclose(quarter.yaw, 90) &&
      nclose(half.yaw, 90),
  );
  // 2. A joint fading out.
  const joint: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
    start: 0,
    end: 1,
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
  TestValidator.equals(
    "joint",
    [joint.bone, joint.blend],
    ["leftLowerArm", "add"],
  );
  close(
    "flexion",
    joint.angles.coefficients.slice(0, 6),
    [0, 0, 0, 300, -450, 180],
  );
  close("weight", joint.weight?.coefficients ?? [], [1, 0, 0, -10, 15, -6]);

  // 3. An aim.
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "steady", length: 1, fixed: true }],
  });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const head = body.poseResolution.resolveMap(display(context.entry.posture))[
    AutoMovieEngineBoneIndex.head
  ]!;
  const forward = AutoMovieEngineQuaternion.rotateVector(head.worldRotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const authored = AutoMovieMotionHumanLook.aim(context, {
    phases,
    start: "start",
    end: "end",
    effector: { type: "bone", bone: "head" },
    root: "neck",
    axis: { x: 0, y: 0, z: 1 },
    track: "live",
    target: {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.add(head.worldPosition, forward),
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  });
  const chain = authored.tracks.find((track) => track.type === "aim")?.chain;
  TestValidator.equals("a live look authors the head's aim chain", chain, [
    { bone: "neck", weight: 0.5 },
    { bone: "head", weight: 1 },
  ]);
  const aim: IAutoMovieMotionHumanPreparedAim = prepareHumanAimTrack({
    start: 0,
    end: 2,
    input: "partner",
    bones: ["neck", "head"],
    weights: [0.4, 1],
    axis: { x: 0, y: 0, z: 1 },
  });
  TestValidator.equals(
    "aim",
    [aim.type, aim.input, aim.chain],
    [
      "aim",
      "partner",
      [
        { bone: "neck", weight: 0.4 },
        { bone: "head", weight: 1 },
      ],
    ],
  );
  TestValidator.error("aim short", (): IAutoMovieMotionHumanPreparedAim =>
    prepareHumanAimTrack({
      start: 0,
      end: 2,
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
