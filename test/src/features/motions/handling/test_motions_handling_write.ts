import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWrite,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { writeAdmission } from "../../../../../packages/motions/src/handling/internal/writeAdmission";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A carried tool keeps its working point against a separate stable surface.
 *
 * Scenarios:
 *
 * 1. Admit a carried pen and fixed paper. Refuse self-reference, a fixed pen,
 *    unstable paper and a tip that rides a slider.
 * 2. Display the nib at the endpoints, corner and midpoints of a 30 mm by 10 mm
 *    stroke using the same film seconds in shuffled order.
 * 3. Refuse the first unreachable vertex of a stroke that begins in reach.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the admission conditions and the two-edge stroke's landmark checks.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises writing admission and reads the displayed nib through the authored write plan on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations Computes stroke landmarks and bounds the refused vertex's distance using the triangle inequality.
 */
export async function test_motions_handling_write(): Promise<void> {
  const nib: Pick<IAutoMovieAffordance, "id" | "kind"> = {
    id: "nib",
    kind: "socket",
  };
  writeAdmission.surface("pen", "paper", {}, () => true);
  writeAdmission.tip({}, nib);
  assert.throws(
    () => writeAdmission.surface("pen", "pen", {}, () => true),
    refused("on"),
  );
  assert.throws(
    () => writeAdmission.surface("pen", "paper", { fixed: true }, () => true),
    refused("on"),
  );
  assert.throws(
    () => writeAdmission.surface("pen", "paper", {}, () => false),
    refused("on"),
  );
  const tool = { articulate: (): { affordances: [] } => ({ affordances: [] }) };
  writeAdmission.tip(tool, nib);
  assert.throws(
    () => writeAdmission.tip(tool, { ...nib, rides: "slider" }),
    refused("tip"),
  );
  await checkStroke();
}

/* Keep the working point on the stored fixture's short bent stroke. */
async function checkStroke(): Promise<void> {
  const body: Awaited<ReturnType<typeof humanFixtureBody>> =
    await humanFixtureBody("m-average");
  const entry: ReturnType<typeof motionActionContext> = motionActionContext(
    body,
    {},
  );
  const wrist: IAutoMovieResolvedBone = motionActionContext
    .display(body, entry.entry.posture)
    .bones.get("rightHand")!;
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  function frame(
    translation: IAutoMovieVector3,
  ): IAutoMovieAffordance["frame"] {
    return { translation, rotation: identity, scale: { x: 1, y: 1, z: 1 } };
  }
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const tip: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0.08 };
  const offset: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.add(offset, tip);
  function nib(hand: IAutoMovieResolvedBone): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, lever),
    );
  }
  const pen: IAutoMovieMotionHumanProp = {
    subject: "pen",
    frame: {
      position: AutoMovieEngineVector3.add(
        wrist.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, offset),
      ),
      rotation: wrist.worldRotation,
    },
    points: {},
    affordances: [
      { id: "grip", kind: "handle", extent: null, frame: frame(zero) },
      { id: "nib", kind: "socket", extent: null, frame: frame(tip) },
    ],
  };
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.add(nib(wrist), {
    x: -0.025,
    y: 0.025,
    z: 0.08,
  });
  const paper: IAutoMovieMotionHumanProp = {
    subject: "paper",
    frame: { position: origin, rotation: identity },
    fixed: true,
    points: {},
    affordances: [
      { id: "plane", kind: "surface", extent: null, frame: frame(zero) },
    ],
  };
  const params: IAutoMovieMotionHumanWrite = {
    tool: "pen",
    tip: "nib",
    on: "paper",
    surface: "plane",
    duration: 0.8,
    stroke: [
      { x: 0, z: 0 },
      { x: 0.03, z: 0 },
      { x: 0.03, z: 0.01 },
    ],
  };
  const options = { props: [pen, paper], holds: { right: pen.subject } };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanOperate.write.plan(
      motionActionContext(body, params, options),
    );
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const firstBeyond: number = 2;
  assert.throws(
    () =>
      AutoMovieMotionHumanOperate.write.plan(
        motionActionContext(
          body,
          {
            ...params,
            stroke: [
              params.stroke[0]!,
              { x: firstBeyond, z: 0 },
              { x: 4, z: 0 },
            ],
          },
          options,
        ),
      ),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "reach");
      assert.equal(error.axis, "prop");
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 0,
        maximum: arm,
        unit: "m",
      });
      // The reachable opening wrist is at most an arm's length from the shoulder.
      assert.ok(
        typeof error.value === "number" &&
          Math.abs(error.value - firstBeyond) <= arm + 1e-6,
      );
      return true;
    },
  );
  plan.prepare?.();
  const start: number =
    plan.events.find((event) => event.name === "strokeStart")!.share *
    plan.duration;
  const end: number =
    plan.events.find((event) => event.name === "strokeEnd")!.share *
    plan.duration;
  assert.ok(Math.abs(end - start - params.duration) <= 1e-12);
  const landmarks: readonly (readonly [number, number, number])[] = [
    [1, 0.03, 0.01],
    [0.75, 0.03, 0],
    [0.375, 0.015, 0],
    [0.875, 0.03, 0.005],
    [0, 0, 0],
    [1, 0.03, 0.01],
  ];
  for (const [share, x, z] of landmarks) {
    const displayed: IAutoMovieResolvedBone = motionActionContext
      .display(body, plan.posture(start + (end - start) * share))
      .bones.get("rightHand")!;
    const expected: IAutoMovieVector3 = {
      x: origin.x + x,
      y: origin.y,
      z: origin.z + z,
    };
    assert.ok(
      AutoMovieEngineVector3.distance(nib(displayed), expected) <= 2e-5,
      `the displayed nib meets the landmark at stroke share ${share}`,
    );
  }
}

/** Match the item that would move away from the writing target. */
function refused(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "affordance" &&
    error.axis === axis;
}
