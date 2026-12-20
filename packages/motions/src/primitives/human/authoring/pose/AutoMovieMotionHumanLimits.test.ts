import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type { IAutoMovieMotionHumanLimits } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanLimits,
  AutoMovieMotionHumanPhases,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

type Instant = "cast" | "free" | "start" | "end";

describe("AutoMovieMotionHumanLimits", () => {
  test("limit reads the signed clinical end and answers null for a locked or zero end", (): void => {
    const joint = AutoMovieHumanDefaultHumanoidRom.leftLowerArm!;
    assert.ok(joint.flexion !== null && joint.twist !== null);
    assert.equal(AutoMovieMotionHumanLimits.limit({ bone: "leftLowerArm", motion: "flexion" }), joint.flexion.max);
    assert.equal(AutoMovieMotionHumanLimits.limit({ bone: "leftLowerArm", motion: "extension" }), null);
    assert.equal(AutoMovieMotionHumanLimits.limit({ bone: "leftLowerArm", motion: "abduction" }), null);
    assert.equal(AutoMovieMotionHumanLimits.limit({ bone: "leftLowerArm", motion: "external" }), joint.twist.max);
    assert.equal(AutoMovieMotionHumanLimits.limit({ bone: "leftLowerArm", motion: "internal" }), joint.twist.min);
    assert.ok(joint.flexion.max > 0 && joint.twist.max > 0 && joint.twist.min < 0);
  });

  test("of reads the body's joint ranges and follows a narrowed body", async (): Promise<void> => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const own = AutoMovieMotionHumanLimits.of(context);
    const elbow = own.joints.leftLowerArm;
    assert.ok(elbow !== undefined);
    assert.ok(elbow.flexion.minimum <= 0 && elbow.flexion.maximum > 0);
    assert.ok(own.joints.leftUpperArm !== undefined && own.joints.rightUpperArm !== undefined);

    const narrowedBody = AutoMovieMotionHumanBody.narrow(body, {
      leftLowerArm: {
        flexion: { minimum: 0, maximum: 30 },
        abduction: { minimum: 0, maximum: 0 },
        twist: { minimum: -45, maximum: 45 },
      },
    });
    const narrowed = AutoMovieMotionHumanLimits.of(motionActionContext(narrowedBody, {}));
    assert.equal(narrowed.joints.leftLowerArm?.flexion.maximum, 30);
    assert.equal(narrowed.joints.leftLowerArm?.abduction.maximum, 0);
    assert.equal(narrowed.joints.leftLowerArm?.twist.maximum, 45);
    assert.ok(
      (narrowed.joints.rightLowerArm?.flexion.maximum ?? 0) > 30,
      "the other elbow keeps its body range",
    );
  });

  test("narrow declares ranges the compiled action holds over its window, refusing an inverted or widened range", async (): Promise<void> => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const compile = (joints: IAutoMovieMotionHumanLimits.INarrow<Instant>["joints"]) =>
      AutoMovieMotionCompiler.human<"cast" | "free">({
        type: "human",
        timing: AutoMovieMotionHumanPhases.sequenceResult<"cast" | "free">({
          phases: [
            { name: "cast", length: 0.6, fixed: true, event: false },
            { name: "free", length: 0.4, fixed: true },
          ],
        }),
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "jointLimits", index: 0 }],
        policy: {},
      })(context, {
        operands: [AutoMovieMotionHumanLimits.narrow<Instant>({ start: "cast", end: "free", joints })],
      });
    const cast: IAutoMovieMotionHumanLimits.IJoint = {
      flexion: { minimum: 0, maximum: 30 },
      abduction: { minimum: 0, maximum: 0 },
      twist: { minimum: -45, maximum: 45 },
    };
    const declared = AutoMovieMotionHumanLimits.narrow<Instant>({ start: "cast", end: "free", joints: { leftLowerArm: cast } });
    assert.deepEqual(declared, { type: "jointLimits", props: { start: "cast", end: "free", joints: { leftLowerArm: cast } } });
    // The cast phase opens at 0 s and the free instant falls at 0.6 s.
    const motion = requireMotionValue(compile({ leftLowerArm: cast }));
    assert.deepEqual(motion.limits, [{ start: 0, end: 0.6, joints: { leftLowerArm: cast } }]);
    for (const flexion of [{ minimum: 40, maximum: 30 }, { minimum: 0, maximum: 160 }]) {
      const result = compile({ leftLowerArm: { ...cast, flexion } });
      assert.ok(!result.success);
      const finding = result.errors[0]!;
      assert.deepEqual([finding.kind, finding.axis], ["parameter", "operands[0].props.joints.leftLowerArm.flexion"]);
    }
  });
});
