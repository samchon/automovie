import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreHumanoidBoneParents,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanDuck,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

describe("AutoMovieMotionHumanDuck", () => {
  test("bowJoints returns a fresh proximal-to-distal trunk and head bone list", (): void => {
    const joints = AutoMovieMotionHumanDuck.bowJoints();
    assert.equal(joints[0], "spine");
    assert.equal(joints.at(-1), "head");
    assert.equal(new Set(joints).size, joints.length);
    for (let i = 1; i < joints.length; ++i)
      assert.equal(
        AutoMovieCoreHumanoidBoneParents[joints[i]!],
        joints[i - 1],
        `${joints[i - 1]} before ${joints[i]}`,
      );
    joints.push("hips");
    assert.equal(AutoMovieMotionHumanDuck.bowJoints().at(-1), "head");
    assert.equal(AutoMovieMotionHumanDuck.bowJoints().includes("hips"), false);
  });

  test("under keeps the crown, forehead and headBack the authored margin below an edge and recovers", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const regions = ["crown", "forehead", "headBack"] as const;
    const regionY = (bones: IAutoMovieResolvedBones): number[] =>
      regions.map((region) =>
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          body.surfaces.regions[region],
        )(bones[AutoMovieCoreBoneIndex[body.surfaces.regions[region].bone]]!).y);
    const standing = body.poseResolution.resolveMap(display(context.entry.posture));
    const before = regionY(standing);
    const edge = before[0]! - 0.35;
    const gap = 0.05;
    const timing = AutoMovieMotionHumanPhases.sequenceResult<"wait" | "pass" | "rise">({
      phases: [
        { name: "wait", length: 0.4, fixed: true, event: false },
        { name: "pass", length: 0.5, fixed: true, event: false },
        { name: "rise", length: 0.6, fixed: true, event: false },
      ],
    });
    const prepare = AutoMovieMotionCompiler.human<"wait" | "pass" | "rise">({
      type: "human",
      timing,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "keepClear", index: 0 }],
      policy: {},
    });
    const under = AutoMovieMotionHumanDuck.under<"wait" | "pass" | "rise">({
      edge: {
        type: "world",
        transform: {
          position: { x: 0, y: edge, z: 0 },
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        },
      },
      start: "pass",
      end: "rise",
      margin: gap,
    });
    assert.equal(under.type, "keepClear");
    assert.deepEqual(under.props.regions, regions);
    assert.equal(under.props.gap, gap);
    assert.equal(under.props.start, "pass");
    assert.equal(under.props.end, "rise");
    assert.equal(under.props.obstacle.type, "surface");

    const motion = requireMotionValue(prepare(context, { operands: [under] }));
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const shown = (time: number): IAutoMovieResolvedBones =>
      body.poseResolution.resolveMap(display(read(time, [], undefined, context.entry.posture)));
    for (let time = 0.45; time <= 0.85; time += 0.05) {
      for (const [index, y] of regionY(shown(time)).entries())
        assert.ok(y <= edge - gap + 0.02, `${regions[index]} at ${time} s: ${y}`);
    }
    regionY(shown(0)).forEach((y, index) => assert.ok(y > edge, `${regions[index]} before`));
    regionY(shown(motion.end)).forEach((y, index) =>
      assert.ok(Math.abs(y - before[index]!) < 0.01, `${regions[index]} recovered`));
    const again = requireMotionValue(prepare(context, { operands: [under] }));
    const readAgain = AutoMovieMotionHumanEvaluator.prepareRead(body, again);
    for (const time of [0.25, 0.5, motion.end]) {
      const a: IAutoMovieVector3 = {
        x: 0,
        y: regionY(shown(time))[0]!,
        z: 0,
      };
      const b = regionY(body.poseResolution.resolveMap(
        display(readAgain(time, [], undefined, context.entry.posture)),
      ))[0]!;
      assert.ok(Math.abs(a.y - b) < 1e-12, `${time} s deterministic`);
    }
  });
});
