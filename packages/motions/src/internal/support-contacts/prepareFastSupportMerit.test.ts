import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";
import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareFastSupportMerit } from "./prepareFastSupportMerit";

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
