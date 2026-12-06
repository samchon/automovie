import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareRopeRappel } from "./prepareRopeRappel";
import { upright } from "./rope-support/upright";

describe("prepareRopeRappel", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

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
    const climbed = upright(climbCtx, climbCtx.params);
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

    const prepared = prepareRopeRappel(rappelCtx, rappelCtx.params);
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
    assert.throws(
      () => prepareRopeRappel(twoBrakesCtx, twoBrakesCtx.params),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "hand",
    );
  });
});
