import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";
import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareFastSupportMerit } from "./prepareFastSupportMerit";

test("earlier keys skip losing goals and keep exact winning scores", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shapes: ReturnType<typeof prepareBodyFloorShapes> = prepareBodyFloorShapes(body);
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  };
  const key: Float64Array = new Float64Array([0]);
  let reads: number = 0;
  const point: IAutoMovieVector3 = {
    get x(): number {
      ++reads;
      return 10;
    },
    y: 0,
    z: 0,
  };
  function prepare(price: number): ReturnType<typeof prepareFastSupportMerit> {
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      { bone: "leftFoot", required: true, goal: { x: 5, y: 0, z: 0 } },
      { bone: "rightFoot", goal: point, price, bound: 0.01 },
    ];
    return prepareFastSupportMerit(
      body, shapes, [{ kind: "heading", axis: "yaw" }], posture,
      targets, [["rightFoot"]], [], key, 1, 0.001, 0.001,
    );
  }
  const merit: ReturnType<typeof prepare> = prepare(1);
  for (const x of [key, new Float64Array([45]), key]) {
    const full: IHumanBodyFitMeritEvaluation = merit.evaluate(x);
    const exact: number = full.violation;
    assert.ok(exact > 1);
    reads = 0;
    assert.equal(merit.seedViolation(x, 1), 1);
    assert.equal(reads, 0);
    assert.equal(merit.seedViolation(x, exact), exact);
    assert.equal(merit.seedViolation(x, Infinity), exact);
    assert.equal(reads, 2);
    assert.equal(full.r.spots.length, full.r.heights.length);
    const floor: number[] = full.r.heights.map((height: number, i: number): number =>
      full.touching.includes(i) ? height : Math.min(0, height),
    );
    const expected: number[] = [...full.misses.goals.flat(), ...floor];
    const actual: number[] = merit.supportResidual(x);
    assert.equal(actual.length, expected.length);
    for (let i: number = 0; i < expected.length; ++i) {
      assert.ok(nclose(actual[i]!, expected[i]!, 0), `support residual ${i}`);
      if (expected[i] === 0) assert.equal(actual[i], expected[i], `zero sign at ${i}`);
    }
  }
  // A later negative contribution can reverse an apparently losing prefix.
  const signed: ReturnType<typeof prepare> = prepare(-100);
  const exact: number = signed.evaluate(key).violation;
  assert.ok(exact < 0);
  assert.equal(signed.seedViolation(key, 0), exact);
});

test("seeded support updates preserve clamped joint and parent frames", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shapes: ReturnType<typeof prepareBodyFloorShapes> = prepareBodyFloorShapes(body);
  const variables: IAutoMovieMotionHumanJacobian.IVariable[] = [
    { kind: "heading", axis: "yaw" },
    { kind: "angle", bone: "leftLowerArm", axis: 0 },
    { kind: "angle", bone: "leftLowerArm", axis: 2 },
  ];
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [22, 7, 0], rightLowerLeg: [37, 0, 0] },
    limbs: {},
  };
  const key: Float64Array = new Float64Array(variables.length);
  function prepare(seed?: IHumanBodyFitMeritEvaluation): ReturnType<typeof prepareFastSupportMerit> {
    return prepareFastSupportMerit(
      body, shapes, variables, posture, [], [["rightFoot"]], [], key, 1, 0.001, 0.001, seed,
    );
  }
  const seed: IHumanBodyFitMeritEvaluation = prepare().evaluate(key);
  const merit: ReturnType<typeof prepareFastSupportMerit> = prepare(seed);
  for (const x of [key, new Float64Array([45, 200, 12]), key]) {
    const { r }: IHumanBodyFitMeritEvaluation = merit.evaluate(x);
    const full: IAutoMovieResolvedBones = shapes.posing(shapes.resolve(r.written).pose);
    for (const bone of ["leftUpperArm", "leftLowerArm", "rightFoot"] as const) {
      const index: number = AutoMovieCoreBoneIndex[bone];
      assert.deepEqual(r.bones[index], full[index]);
    }
  }
});
