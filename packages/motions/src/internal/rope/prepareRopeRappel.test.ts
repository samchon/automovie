import { requireMotionValue } from "../test/motions/requireMotionValue";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { prepareRopeRappel } from "./prepareRopeRappel";
import { upright } from "./rope-support/upright";
import { readMotionFinding } from "../test/motions/readMotionFinding";

describe("prepareRopeRappel", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  /** Compose the course on its own clock, as any caller of the mechanic does. */
  function compose(
    context: IAutoMovieMotionHumanActionContext,
    { phases, base }: IAutoMovieMotionHumanBase.IPreparedRopeTraverse,
  ): IAutoMovieMotionHumanPrepared {
    return requireMotionValue(prepareHumanBaseOnly(context, { clocks: [phases], parts: [base] }));
  }

  function ropeProp(length: number): IAutoMovieMotionHumanProp {
    const bar: IAutoMovieAffordance = {
      id: "line",
      kind: "bar",
      frame: {
        translation: { x: 0, y: length / 2, z: 0 },
        rotation: quarterZ,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      length,
    };
    return {
      subject: "rope",
      fixed: true,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      affordances: [bar],
    };
  }

  test("lands from a single-hand braking rope lock one step above the floor and refuses zero or two braking grips", async () => {
    const body = await humanFixtureBody("m-average");
    const rope = ropeProp(5);
    const climbCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 0 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [rope] },
    );
    const climbed = compose(climbCtx, requireMotionValue(upright(climbCtx, climbCtx.params)));
    const lockTime = climbed.events.find((e) => e.name === "lock")?.time ?? climbed.end;
    const lockPose = AutoMovieMotionHumanPosture.prepareDisplay(body)(
      AutoMovieMotionHumanEvaluator.prepareRead(body, climbed)(lockTime, []),
    );

    const lineSupport = {
      kind: "prop" as const,
      subject: "rope",
      affordance: "line",
      carries: false,
    };
    const rappelCtx = motionActionContext(
      body,
      {
        kind: "descend" as const,
        style: "rappel" as const,
        rope: "rope",
        line: "line",
        speed: 1.2,
      },
      {
        pose: lockPose,
        base: { kind: "hanging" },
        props: [rope],
        holds: { right: "rope" },
        supports: [
          { part: "rightHand", kind: "grip", support: lineSupport },
          { part: "leftFoot", kind: "plant", support: lineSupport },
          { part: "rightFoot", kind: "plant", support: lineSupport },
        ],
      },
    );

    const course = requireMotionValue(prepareRopeRappel(rappelCtx, rappelCtx.params));
    assert.equal(course.base.ends?.kind, "standing");
    // A stated speed reads only the beat and the step.
    assert.deepEqual(course.base.defaults.map(({ key }) => key), ["rope.beat", "rope.step"]);
    // The feet land in turn and settle before the brake hand lets go at the end.
    const { phases } = course;
    assert.ok(phases.time("floorLeft") < phases.time("floorRight"));
    assert.ok(phases.time("floorRight") < phases.time("settle"));
    assert.ok(phases.time("settle") < phases.end);
    assert.equal(phases.time("release"), phases.end);
    // Every rope contact names the line and carries nothing.
    const roped = course.base.contacts.filter(({ support }) => support.kind === "prop" && support.subject === "rope");
    assert.ok(roped.length > 0);
    for (const { support } of roped)
      assert.deepEqual(
        support.kind === "prop" && [support.affordance, support.carries],
        ["line", false],
      );
    const prepared = compose(rappelCtx, course);
    assert.equal(prepared.end, course.phases.end);
    assert.equal(prepared.ends?.kind, "standing");
    assert.equal(prepared.defaults.length, 2);

    const twoBrakesCtx = motionActionContext(
      body,
      rappelCtx.params,
      {
        pose: lockPose,
        base: { kind: "hanging" },
        props: [rope],
        holds: { left: "rope", right: "rope" },
        supports: [
          { part: "leftHand", kind: "grip", support: lineSupport },
          { part: "rightHand", kind: "grip", support: lineSupport },
          { part: "leftFoot", kind: "plant", support: lineSupport },
          { part: "rightFoot", kind: "plant", support: lineSupport },
        ],
      },
    );
    const twoBrakes = prepareRopeRappel(twoBrakesCtx, twoBrakesCtx.params);
    assert.equal(readMotionFinding(twoBrakes).axis, "hand");
    assert.equal(twoBrakes.value, null);
  });
});
