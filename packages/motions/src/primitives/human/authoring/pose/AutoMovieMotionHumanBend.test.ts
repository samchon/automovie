import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("AutoMovieMotionHumanBend", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;

  const setup = async (): Promise<void> => {
    body ??= await humanFixtureBody("m-average");
    context ??= motionActionContext(body, {});
  };

  const reach = (
    elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
    target: IAutoMovieVector3,
  ) => {
    const timing = AutoMovieMotionHumanPhases.sequenceResult<"reach" | "hold" | "release">({
      phases: [
        { name: "reach", length: 0.3, fixed: true, event: false },
        { name: "hold", length: 0.4, fixed: true, event: false },
        { name: "release", length: 0.3, fixed: true, event: false },
      ],
    });
    const prepare = AutoMovieMotionCompiler.human<"reach" | "hold" | "release">({
      type: "human",
      timing,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "reachArm", index: 0 }],
      policy: {},
    });
    const part: IAutoMovieMotionHumanPartReachArm<"start" | "end" | "reach" | "hold" | "release"> =
      AutoMovieMotionHumanReach.arm<"start" | "end" | "reach" | "hold" | "release">({
        side: "right",
        stages: [{
          type: "goal",
          start: "hold",
          end: "release",
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "world", transform: { position: target, rotation: identity } },
            align: "frame",
          },
        }],
        start: "start",
        back: "end",
        ...(elbow === undefined ? {} : { elbow }),
      });
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepare(context, { operands: [part] }),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const shown = (time: number): IAutoMovieResolvedBones =>
      body.poseResolution.resolveMap(display(read(time, [], undefined, context.entry.posture)));
    const at = shown(0.5);
    const palm = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      body.surfaces.regions.palmRight,
    )(at[AutoMovieCoreBoneIndex.rightHand]!);
    return {
      motion,
      bones: at,
      palm,
      shoulder: at[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
      elbow: at[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition,
      wrist: at[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
    };
  };

  const targetOf = (): IAutoMovieVector3 => {
    const shoulder = body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!;
    return {
      x: shoulder.x - 0.06,
      y: shoulder.y - 0.12,
      z: shoulder.z + 0.6 * (body.measure.upperArm + body.measure.forearm),
    };
  };

  /** A low-side target whose bent arm leaves the elbow free to follow its hint. */
  const sideTargetOf = (): IAutoMovieVector3 => {
    const shoulder = body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!;
    const armLength: number = body.measure.upperArm + body.measure.forearm;
    return {
      x: shoulder.x - 0.4 * armLength,
      y: shoulder.y - 0.2 * armLength,
      z: shoulder.z + 0.1 * armLength,
    };
  };

  test("arm selects the named elbow preset for the same reach", async (): Promise<void> => {
    await setup();
    const option = AutoMovieMotionHumanBend.arm("akimbo");
    assert.equal(option.type, "preset");
    assert.equal(option.preset, "akimbo");
    const target = sideTargetOf();
    const hang = reach(AutoMovieMotionHumanBend.arm("hang"), target);
    const akimbo = reach(option, target);

    assert.ok(AutoMovieCoreVector3.distance(akimbo.palm, target) < 0.06, "akimbo reaches its goal");
    assert.ok(AutoMovieCoreVector3.distance(hang.palm, target) < 0.06, "hang reaches its goal");
    assert.ok(
      AutoMovieCoreVector3.distance(hang.elbow, akimbo.elbow) > 0.01,
      "the two presets place the elbow apart",
    );
    assert.ok(
      akimbo.elbow.x < hang.elbow.x - 0.004,
      `akimbo stands the right elbow wider out: ${akimbo.elbow.x} vs ${hang.elbow.x}`,
    );
    assert.ok(
      akimbo.elbow.y > hang.elbow.y + 0.008,
      `akimbo raises the elbow toward waist height: ${akimbo.elbow.y} vs ${hang.elbow.y}`,
    );
    const again = reach(option, target);
    assert.ok(AutoMovieCoreVector3.distance(akimbo.elbow, again.elbow) < 1e-12);
  });

  test("toward bends the elbow toward the authored pole frame", async (): Promise<void> => {
    await setup();
    const shoulder = body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!;
    const armLength: number = body.measure.upperArm + body.measure.forearm;
    const target = sideTargetOf();
    const outUp = AutoMovieMotionHumanBend.toward({
      type: "world",
      transform: {
        position: {
          x: shoulder.x - 0.5 * armLength,
          y: shoulder.y + 0.8 * armLength,
          z: shoulder.z,
        },
        rotation: identity,
      },
    });
    const inDown = AutoMovieMotionHumanBend.toward({
      type: "world",
      transform: {
        position: {
          x: shoulder.x + 0.5 * armLength,
          y: shoulder.y - 0.8 * armLength,
          z: shoulder.z,
        },
        rotation: identity,
      },
    });
    assert.equal(outUp.type, "pole");
    assert.equal(inDown.type, "pole");

    const noPole = reach(undefined, target);
    const high = reach(outUp, target);
    const low = reach(inDown, target);
    for (const bent of [high, low])
      assert.ok(AutoMovieCoreVector3.distance(bent.palm, target) < 0.06);
    assert.ok(
      AutoMovieCoreVector3.distance(high.elbow, low.elbow) > 0.015,
      "opposite poles place the elbow apart",
    );
    assert.ok(
      high.elbow.x < low.elbow.x - 0.005,
      `the outward pole draws the right elbow out: ${high.elbow.x} vs ${low.elbow.x}`,
    );
    assert.ok(
      high.elbow.y > low.elbow.y + 0.01,
      `the upward pole raises the elbow: ${high.elbow.y} vs ${low.elbow.y}`,
    );
    assert.ok(
      AutoMovieCoreVector3.distance(high.elbow, noPole.elbow) > 0.01,
      "the outward pole moves the elbow from the unnamed bend",
    );
    assert.ok(
      AutoMovieCoreVector3.distance(low.elbow, noPole.elbow) > 0.002,
      "the inward pole moves the elbow from the unnamed bend",
    );
    assert.ok(
      high.elbow.x < noPole.elbow.x - 0.004 && high.elbow.y > noPole.elbow.y + 0.01,
      "the outward pole moves the elbow outward and up",
    );
    assert.ok(
      low.elbow.x > noPole.elbow.x + 0.0005 && low.elbow.y < noPole.elbow.y - 0.001,
      "the inward pole moves the elbow inward and down",
    );
    const repeated = reach(outUp, target);
    assert.ok(AutoMovieCoreVector3.distance(high.elbow, repeated.elbow) < 1e-12);
  });

  test("solve places the elbow at a feasible least-strain bend that reaches the goal", async (): Promise<void> => {
    await setup();
    assert.deepEqual(AutoMovieMotionHumanBend.solve(), { type: "strain" });
    const target = targetOf();
    const solved = reach(AutoMovieMotionHumanBend.solve(), target);
    assert.ok(AutoMovieCoreVector3.distance(solved.palm, target) < 0.06, `${AutoMovieCoreVector3.distance(solved.palm, target)}`);
    assert.ok(Number.isFinite(solved.elbow.x) && Number.isFinite(solved.elbow.y) && Number.isFinite(solved.elbow.z));
    const again = reach(AutoMovieMotionHumanBend.solve(), target);
    assert.ok(AutoMovieCoreVector3.distance(solved.elbow, again.elbow) < 1e-12);
  });

  test("level holds the upper arm level and forearmLevel holds the forearm level", async (): Promise<void> => {
    await setup();
    assert.deepEqual(AutoMovieMotionHumanBend.level(), { type: "level" });
    assert.deepEqual(AutoMovieMotionHumanBend.forearmLevel(), { type: "forearmLevel" });
    const target = targetOf();
    const level = reach(AutoMovieMotionHumanBend.level(), target);
    assert.ok(AutoMovieCoreVector3.distance(level.palm, target) < 0.06, `${AutoMovieCoreVector3.distance(level.palm, target)}`);
    assert.ok(Math.abs(level.elbow.y - level.shoulder.y) < 0.03, `${level.elbow.y} vs ${level.shoulder.y}`);
    const forearm = reach(AutoMovieMotionHumanBend.forearmLevel(), target);
    assert.ok(AutoMovieCoreVector3.distance(forearm.palm, target) < 0.06, `${AutoMovieCoreVector3.distance(forearm.palm, target)}`);
    assert.ok(Math.abs(forearm.elbow.y - forearm.wrist.y) < 0.03, `${forearm.elbow.y} vs ${forearm.wrist.y}`);
  });

  test("crossed folds both palms onto opposite upper arms with the authored timing options", (): void => {
    const part = AutoMovieMotionHumanBend.crossed({
      folded: "folded",
      part: "part",
      back: "end",
    });
    assert.equal(part.type, "reachBoth");
    const both = part as IAutoMovieMotionHumanPartReachBoth<"folded" | "part" | "end">;
    assert.equal(both.props.left.side, "left");
    assert.equal(both.props.right.side, "right");
    const leftGoal = both.props.left.stages[0]!;
    if (leftGoal.type !== "goal") assert.fail(leftGoal.type);
    assert.equal(leftGoal.start, "folded");
    assert.equal(leftGoal.end, "part");
    assert.equal(leftGoal.goal.target.type, "segment");
    if (leftGoal.goal.target.type === "segment") {
      assert.equal(leftGoal.goal.target.link, "rightUpperArm");
      assert.equal(leftGoal.goal.target.face, "front");
    }
    assert.equal(both.props.right.rests?.[0]?.part, "lowerArm");
    assert.equal(both.props.right.rests?.[0]?.on, "leftLowerArm");
    assert.equal(both.props.right.back, "end");
    const folded = AutoMovieMotionHumanBend.crossed({ folded: "folded" });
    assert.equal(folded.props.right.back, undefined);
    assert.equal(folded.props.left.side, "left");
    assert.equal(folded.props.right.side, "right");
    const rightGoal = folded.props.right.stages[0]!;
    if (rightGoal.type !== "goal") assert.fail(rightGoal.type);
    assert.equal(rightGoal.end, undefined);
  });
});
