import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.test.ts",
  line: 14,
  column: 3,
};

describe("compiler humanoid body products", () => {
  test("humanoid, measure and humanSegments produce deterministic canonical rig and physical segments", () => {
    const compiler = motionSession();
    const human: IAutoMovieHumanInput = {
      type: "human",
      id: "m-average",
      location,
      parameters: M_AVERAGE.params,
    };
    const first = compiler.model.product(human, { type: "humanoid" });
    const second = compiler.model.product(human, { type: "humanoid" });
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));
    assert.ok(first.value.skeleton.bones.length > 0);
    assert.deepEqual(first.value.joints, second.value.joints);

    const measure = compiler.model.product(human, { type: "measure" });
    if (!measure.success) assert.fail(JSON.stringify(measure.errors));
    assert.ok(measure.value.stature > 1.5 && measure.value.stature < 2.1);

    const segments = compiler.model.product(human, { type: "humanSegments" });
    if (!segments.success) assert.fail(JSON.stringify(segments.errors));
    assert.ok(segments.value.segments.length > 0);
    assert.ok(segments.value.mass > 40);
  });

  test("validatePose admits within-range joints and reports out-of-range elbow flexion", () => {
    const compiler = motionSession();
    const human: IAutoMovieHumanInput = {
      type: "human",
      id: "m-average-rom",
      location,
      parameters: M_AVERAGE.params,
    };
    const humanoid = compiler.model.product(human, { type: "humanoid" });
    if (!humanoid.success) assert.fail(JSON.stringify(humanoid.errors));
    const skeleton = humanoid.value.skeleton;
    const elbowMax = AutoMovieHumanDefaultHumanoidRom.leftLowerArm?.flexion?.max ?? 145;

    const valid: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 }],
    };
    assert.equal(compiler.motion.validatePose(valid, skeleton).valid, true);

    const exceeded: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: [{ bone: "leftLowerArm", flexion: elbowMax + 40, abduction: 0, twist: 0 }],
    };
    assert.equal(compiler.motion.validatePose(exceeded, skeleton).valid, false);
  });
});
