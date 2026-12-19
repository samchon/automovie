import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanTrunk,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

const identity = { x: 0, y: 0, z: 0, w: 1 };

function compilePart(
  context: IAutoMovieMotionHumanActionContext,
  operation: "trunkLean" | "trunkTurn" | "trunkCrouch" | "trunkHead",
  part: IAutoMovieMotionHumanOperand<"start" | "end" | "move" | "wait">,
): IAutoMovieMotionHumanPrepared {
  return requireMotionValue(preparePart(context, operation, part));
}

function preparePart(
  context: IAutoMovieMotionHumanActionContext,
  operation: "trunkLean" | "trunkTurn" | "trunkCrouch" | "trunkHead",
  part: IAutoMovieMotionHumanOperand<"start" | "end" | "move" | "wait">,
): ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<"wait" | "move">>> {
  const prepare = AutoMovieMotionCompiler.human<"wait" | "move">({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<"wait" | "move">({
      phases: [
        { name: "wait", length: 0.5, fixed: true, event: false },
        { name: "move", length: 0.5, fixed: true, event: false },
      ],
    }),
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation, index: 0 }],
    policy: {},
  });
  return prepare(context, { operands: [part] });
}

function shown(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
) {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  return (time: number): {
    posture: IAutoMovieMotionHumanPosture;
    bones: IAutoMovieResolvedBones;
  } => {
    const posture = read(time, [], undefined, context.entry.posture);
    return { posture, bones: body.poseResolution.resolveMap(display(posture)) };
  };
}

function bone(bones: IAutoMovieResolvedBones, name: keyof typeof AutoMovieCoreBoneIndex) {
  return bones[AutoMovieCoreBoneIndex[name]]!;
}

describe("AutoMovieMotionHumanTrunk", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;

  const setup = async (): Promise<void> => {
    body ??= await humanFixtureBody("m-average");
    context ??= motionActionContext(body, {});
  };

  test("bow pitches the trunk forward from the hips with the authored back shift and recovers", async (): Promise<void> => {
    await setup();
    const bow = AutoMovieMotionHumanTrunk.bow({
      start: "start",
      end: "end",
      angle: 25,
      back: 0.05,
    }) as IAutoMovieMotionHumanPartTrunkLean<"start" | "end">;
    const motion = compilePart(context, "trunkLean", bow);
    const read = shown(body, context, motion);
    const entry = read(0);
    const peak = read(0.5);
    const end = read(1);
    const forward = (state: ReturnType<typeof read>): number =>
      bone(state.bones, "head").worldPosition.z -
      bone(state.bones, "hips").worldPosition.z;
    assert.ok(forward(peak) > forward(entry) + 0.05, `${forward(peak)} vs ${forward(entry)}`);
    assert.ok(bone(peak.bones, "head").worldPosition.y < bone(entry.bones, "head").worldPosition.y - 0.02);
    assert.ok(AutoMovieCoreVector3.distance(bone(peak.bones, "leftFoot").worldPosition, bone(entry.bones, "leftFoot").worldPosition) < 1e-6);
    assert.ok(AutoMovieCoreVector3.distance(end.posture.root, entry.posture.root) < 1e-6);
    assert.ok(
      AutoMovieCoreVector3.distance(
        bone(end.bones, "head").worldPosition,
        bone(entry.bones, "head").worldPosition,
      ) < 0.01,
    );
    const back = compilePart(
      context,
      "trunkLean",
      AutoMovieMotionHumanTrunk.bow({
        start: "start",
        end: "end",
        angle: 25,
      }) as IAutoMovieMotionHumanPartTrunkLean<"start" | "end">,
    );
    const noBack = shown(body, context, back)(0.5);
    assert.ok(
      bone(peak.bones, "hips").worldPosition.z < bone(noBack.bones, "hips").worldPosition.z - 0.02,
      "back shifts the hips behind the facing",
    );
    assert.deepEqual(
      AutoMovieMotionHumanTrunk.bow({ start: "start", end: "end", angle: 25, back: 0.05 }),
      bow,
    );
  });

  test("lean accepts a direction and positive angle, shifts or leans, and refuses malformed input", async (): Promise<void> => {
    await setup();
    const declared = AutoMovieMotionHumanTrunk.lean<"start" | "end">({
      start: "start",
      end: "end",
      toward: { type: "heading", azimuth: 0 },
      angle: 15,
      share: "hips",
    });
    assert.equal(declared.type, "trunkLean");
    const motion = compilePart(context, "trunkLean", declared);
    const read = shown(body, context, motion);
    const entry = read(0);
    const peak = read(0.5);
    const end = read(1);
    const reach = (state: ReturnType<typeof read>): number =>
      bone(state.bones, "head").worldPosition.z - bone(state.bones, "hips").worldPosition.z;
    // A 15 degree hinge about the hips carries the head forward by about sin(15) of the trunk.
    assert.ok(reach(peak) > reach(entry) + 0.03, `${reach(peak)} vs ${reach(entry)}`);
    for (const side of ["left", "right"] as const)
      assert.ok(AutoMovieCoreVector3.distance(
        bone(peak.bones, `${side}Foot`).worldPosition,
        bone(entry.bones, `${side}Foot`).worldPosition,
      ) < 1e-3, `${side} foot stays planted`);
    assert.ok(AutoMovieCoreVector3.distance(end.posture.root, entry.posture.root) < 1e-6);
    // Toward azimuth 90 (the performer's left) the head goes to +X, not forward.
    const left = shown(body, context, compilePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean<"start" | "end">({
      start: "start",
      end: "end",
      toward: { type: "heading", azimuth: 90 },
      angle: 15,
      share: "hips",
    })))(0.5);
    assert.ok(bone(left.bones, "head").worldPosition.x > bone(entry.bones, "head").worldPosition.x + 0.03);
    assert.ok(Math.abs(reach(left) - reach(entry)) < 0.02);

    const shifted = shown(body, context, compilePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean<"start" | "end">({
      start: "start",
      end: "end",
      toward: { type: "heading", azimuth: 0 },
      shift: 0.08,
    })))(0.5);
    assert.ok(
      bone(shifted.bones, "hips").worldPosition.z > bone(entry.bones, "hips").worldPosition.z + 0.03,
      "a forward shift moves the hips forward",
    );
    const repeated = compilePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean<"start" | "end">({
      start: "start",
      end: "end",
      toward: { type: "heading", azimuth: 0 },
      angle: 15,
      share: "hips",
    }));
    assert.deepEqual(shown(body, context, repeated)(0.5).posture, peak.posture);
  });

  test("lean is refused through the compiler without a direction, without an angle or shift, and for a negative angle", async (): Promise<void> => {
    await setup();
    for (const [props, axis] of [
      [{ start: "start" as const, end: "end" as const, angle: 15 }, "toward"],
      [{ start: "start" as const, end: "end" as const, toward: { type: "heading" as const, azimuth: 0 } }, "angle"],
      [{
        start: "start" as const,
        end: "end" as const,
        toward: { type: "heading" as const, azimuth: 0 },
        angle: -5,
      }, "angle"],
    ] as const) {
      const finding = readMotionFinding(preparePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean(props)));
      assert.deepEqual([finding.kind, finding.axis], ["parameter", axis]);
    }
  });

  test("lean within leans just enough to keep a hand goal in reach, and is refused for a goal no hinge can serve", async (): Promise<void> => {
    await setup();
    const target = {
      type: "world" as const,
      transform: { position: { x: -0.2, y: 1.05, z: 0.65 }, rotation: identity },
    };
    const motion = compilePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean<"start" | "end" | "move">({
      start: "start",
      end: "end",
      within: [{ effector: { type: "hand", side: "right", surface: "palm" }, target }],
    }));
    const read = shown(body, context, motion);
    const entry = read(0);
    const peak = read(0.5);
    assert.ok(
      bone(peak.bones, "head").worldPosition.z - bone(peak.bones, "hips").worldPosition.z >
        bone(entry.bones, "head").worldPosition.z - bone(entry.bones, "hips").worldPosition.z + 0.02,
    );
    assert.ok(AutoMovieCoreVector3.distance(read(1).posture.root, entry.posture.root) < 1e-6);
    const refused = readMotionFinding(preparePart(context, "trunkLean", AutoMovieMotionHumanTrunk.lean<"start" | "end">({
      start: "start",
      end: "end",
      within: [{ effector: { type: "foot", side: "right", point: "sole" }, target }],
    })));
    assert.equal(refused.kind, "parameter");
    assert.match(refused.axis, /effector$/u);
  });

  test("turn twists the spine, keeps the head facing with righting, and refuses an excessive yaw", async (): Promise<void> => {
    await setup();
    const turned = compilePart(context, "trunkTurn", AutoMovieMotionHumanTrunk.turn<"start" | "end">({
      start: "start",
      end: "end",
      by: { type: "yaw", degrees: 30 },
    }));
    const read = shown(body, context, turned);
    const entry = read(0);
    const peak = read(0.5);
    const headTwist = (state: ReturnType<typeof read>): number =>
      (state.posture.joints.spine?.[2] ?? 0) +
      (state.posture.joints.chest?.[2] ?? 0) +
      (state.posture.joints.neck?.[2] ?? 0) +
      (state.posture.joints.head?.[2] ?? 0);
    assert.ok(Math.abs(headTwist(peak) - 30) < 1, `${headTwist(peak)}`);
    assert.ok(Math.abs(headTwist(entry)) < 1e-6);
    assert.ok(AutoMovieCoreVector3.distance(read(1).posture.root, entry.posture.root) < 1e-6);

    // The opposite yaw twists the other way by the same amount.
    const opposite = shown(body, context, compilePart(context, "trunkTurn", AutoMovieMotionHumanTrunk.turn<"start" | "end">({
      start: "start",
      end: "end",
      by: { type: "yaw", degrees: -30 },
    })))(0.5);
    assert.ok(Math.abs(headTwist(opposite) + 30) < 1, `${headTwist(opposite)}`);
    const righted = compilePart(context, "trunkTurn", AutoMovieMotionHumanTrunk.turn<"start" | "end">({
      start: "start",
      end: "end",
      by: { type: "yaw", degrees: 30 },
      righting: true,
    }));
    const rightedPeak = shown(body, context, righted)(0.5);
    assert.ok(
      Math.abs(headTwist(rightedPeak) - 30) > Math.abs(headTwist(peak) - 30) + 5,
      "righting counters the turn in the neck and head",
    );
    const refused = readMotionFinding(preparePart(context, "trunkTurn", AutoMovieMotionHumanTrunk.turn<"start" | "end">({
      start: "start",
      end: "end",
      by: { type: "yaw", degrees: 150 },
    })));
    assert.deepEqual([refused.kind, refused.axis], ["parameter", "by.degrees"]);
  });

  test("crouch sinks the hips into bent knees by the authored depth and pitch", async (): Promise<void> => {
    await setup();
    const part = compilePart(context, "trunkCrouch", AutoMovieMotionHumanTrunk.crouch<"start" | "end">({
      start: "start",
      end: "end",
      depth: { type: "knee", degrees: 70 },
      pitch: 20,
    }));
    const read = shown(body, context, part);
    const entry = read(0);
    const peak = read(0.5);
    const end = read(1);
    assert.ok(bone(peak.bones, "hips").worldPosition.y < bone(entry.bones, "hips").worldPosition.y - 0.05);
    const kneeAngle = (state: ReturnType<typeof read>, side: "left" | "right"): number => {
      const hip = bone(state.bones, `${side}UpperLeg`).worldPosition;
      const knee = bone(state.bones, `${side}LowerLeg`).worldPosition;
      const ankle = bone(state.bones, `${side}Foot`).worldPosition;
      const a = AutoMovieCoreVector3.subtract(hip, knee);
      const b = AutoMovieCoreVector3.subtract(ankle, knee);
      const cos = AutoMovieCoreVector3.dot(a, b) / (Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z));
      return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    };
    assert.ok(kneeAngle(peak, "left") > 50, `${kneeAngle(peak, "left")}`);
    assert.ok(AutoMovieCoreVector3.distance(end.posture.root, entry.posture.root) < 1e-6);
    assert.ok(AutoMovieCoreVector3.distance(peak.posture.root, entry.posture.root) > 0.05);

    for (const side of ["left", "right"] as const)
      assert.ok(AutoMovieCoreVector3.distance(
        bone(peak.bones, `${side}Foot`).worldPosition,
        bone(entry.bones, `${side}Foot`).worldPosition,
      ) < 1e-3, `${side} foot stays planted`);
    const shallower = compilePart(context, "trunkCrouch", AutoMovieMotionHumanTrunk.crouch<"start" | "end">({
      start: "start",
      end: "end",
      depth: { type: "knee", degrees: 35 },
      pitch: 20,
    }));
    const shallowPeak = shown(body, context, shallower)(0.5);
    assert.ok(
      bone(peak.bones, "hips").worldPosition.y < bone(shallowPeak.bones, "hips").worldPosition.y - 0.03,
    );
    const negative = readMotionFinding(preparePart(context, "trunkCrouch", AutoMovieMotionHumanTrunk.crouch<"start" | "end">({
      start: "start",
      end: "end",
      depth: { type: "knee", degrees: -10 },
      pitch: 20,
    })));
    assert.equal(negative.kind, "parameter");
    assert.equal(negative.axis, "depth.degrees");
  });

  test("head brings the authored head point to a world goal and refuses another effector", async (): Promise<void> => {
    await setup();
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const standing = body.poseResolution.resolveMap(display(context.entry.posture));
    const mouth = body.surfaces.regions.mouth;
    const at = {
      x: standing[AutoMovieCoreBoneIndex[mouth.bone]]!.worldPosition.x + mouth.point.x + 0.02,
      y: standing[AutoMovieCoreBoneIndex[mouth.bone]]!.worldPosition.y + mouth.point.y + 0.02,
      z: standing[AutoMovieCoreBoneIndex[mouth.bone]]!.worldPosition.z + mouth.point.z + 0.07,
    };
    const part = AutoMovieMotionHumanTrunk.head<"start" | "move" | "end">({
      start: "start",
      time: "move",
      holdEnd: "move",
      end: "end",
      goal: {
        effector: { type: "head", point: "mouth" },
        target: { type: "world", transform: { position: at, rotation: identity } },
        align: "contact",
      },
    });
    const motion = compilePart(context, "trunkHead", part);
    const read = shown(body, context, motion);
    const peak = read(0.5);
    const moved = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(peak.posture),
    );
    const actual = AutoMovieCoreVector3.add(
      moved[AutoMovieCoreBoneIndex[mouth.bone]]!.worldPosition,
      { x: mouth.point.x, y: mouth.point.y, z: mouth.point.z },
    );
    assert.ok(AutoMovieCoreVector3.distance(actual, at) < 0.05, `${AutoMovieCoreVector3.distance(actual, at)}`);
    const entry = read(0);
    assert.ok(AutoMovieCoreVector3.distance(read(1).posture.root, entry.posture.root) < 1e-6);

    const refused = readMotionFinding(preparePart(context, "trunkHead", {
      type: "trunkHead",
      props: {
        start: "start",
        time: "move",
        end: "end",
        goal: {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: { type: "world", transform: { position: at, rotation: identity } },
        },
      },
    }));
    assert.deepEqual([refused.kind, refused.axis], ["parameter", "goal.effector"]);
  });
});
