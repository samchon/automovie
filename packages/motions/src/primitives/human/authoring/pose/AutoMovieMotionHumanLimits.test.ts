import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanLimits,
  AutoMovieMotionHumanPhases,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

describe("AutoMovieMotionHumanLimits", () => {
  test("limit reads the signed clinical end and answers null for a locked or zero end", (): void => {
    const joint = AutoMovieCoreDefaultHumanoidRom.leftLowerArm!;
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

  test("narrow declares the authored ranges or prepares them and refuses an inverted or widened range", async (): Promise<void> => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const phases = requireMotionValue(
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "cast", length: 0.6, fixed: true, event: false },
          { name: "free", length: 0.4, fixed: true },
        ],
      }),
    );
    const declared = AutoMovieMotionHumanLimits.narrow({
      start: "cast",
      end: "free",
      joints: {
        leftLowerArm: {
          flexion: { minimum: 0, maximum: 30 },
          abduction: { minimum: 0, maximum: 0 },
          twist: { minimum: -45, maximum: 45 },
        },
      },
    });
    assert.equal(declared.type, "jointLimits");
    assert.equal(declared.props.start, "cast");
    assert.equal(declared.props.joints.leftLowerArm?.flexion.maximum, 30);

    const prepared = requireMotionValue(AutoMovieMotionHumanLimits.narrow(context, {
      phases,
      start: "cast",
      end: "free",
      joints: {
        leftLowerArm: {
          flexion: { minimum: 0, maximum: 30 },
          abduction: { minimum: 0, maximum: 0 },
          twist: { minimum: -45, maximum: 45 },
        },
      },
    }));
    assert.equal(prepared.limits.length, 1);
    assert.equal(prepared.limits[0]!.joints.leftLowerArm?.flexion.maximum, 30);
    assert.equal(prepared.limits[0]!.start, 0);
    assert.equal(prepared.limits[0]!.end, 0.6);

    for (const [joints, path] of [
      [{
        leftLowerArm: {
          flexion: { minimum: 40, maximum: 30 },
          abduction: { minimum: 0, maximum: 0 },
          twist: { minimum: -45, maximum: 45 },
        },
      }, "jointLimits.props.joints.leftLowerArm.flexion"],
      [{
        leftLowerArm: {
          flexion: { minimum: 0, maximum: 160 },
          abduction: { minimum: 0, maximum: 0 },
          twist: { minimum: -45, maximum: 45 },
        },
      }, "jointLimits.props.joints.leftLowerArm.flexion"],
    ] as const) {
      const finding = readMotionFinding(AutoMovieMotionHumanLimits.narrow(context, {
        phases,
        start: "cast",
        end: "free",
        joints,
      }));
      assert.deepEqual([finding.kind, finding.axis], ["parameter", path]);
    }
  });
});
