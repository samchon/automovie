import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareRopeFastSlide } from "./prepareRopeFastSlide";
import { upright } from "./rope-support/upright";

describe("prepareRopeFastSlide", () => {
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

  function withRestingRope<P extends object>(
    ctx: IAutoMovieMotionHumanActionContext<P>,
    resting: boolean = true,
  ): IAutoMovieMotionHumanActionContext<P> {
    return {
      ...ctx,
      prop: (name: string) => ({
        ...ctx.prop(name),
        restsThrough: () => resting,
      }),
    };
  }

  test("plans a stop-to-stop quintic slide of duration (distance / speed) * (15 / 8) from a 4-point rope lock", async () => {
    const body = await humanFixtureBody("m-average");
    const rope = ropeProp(6);
    const climbCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 1.4 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [rope] },
    );
    const climbed = upright(climbCtx, climbCtx.params);
    const lockPose = climbed.pose(climbed.end);

    const lineSupport = {
      kind: "prop" as const,
      subject: "rope",
      affordance: "line",
      carries: false,
    };
    const slideCtx = withRestingRope(
      motionActionContext(
        body,
        {
          kind: "descend" as const,
          style: "fastSlide" as const,
          rope: "rope",
          line: "line",
          distance: 0.4,
          speed: 1.5,
        },
        {
          pose: lockPose,
          base: { kind: "hanging" },
          props: [rope],
          supports: [
            { part: "leftHand", kind: "bear", support: lineSupport },
            { part: "rightHand", kind: "bear", support: lineSupport },
            { part: "leftFoot", kind: "plant", support: lineSupport },
            { part: "rightFoot", kind: "plant", support: lineSupport },
          ],
        },
      ),
    );

    const slide = prepareRopeFastSlide(slideCtx, slideCtx.params);
    assert.ok(nclose(slide.end, (0.4 / 1.5) * (15 / 8), 1e-12));
    assert.equal(slide.ends?.kind, "hanging");
    assert.deepEqual(
      slide.events.map((e) => e.name),
      ["slide", "stopped"],
    );
    const startRoot = slide.pose(0).root!;
    const endRoot = slide.pose(slide.end).root!;
    assert.ok(nclose(startRoot.translation.y - endRoot.translation.y, 0.4, 1e-6));
  });

  test("refuses standing entry, non-positive distance, moving bar, or floor-piercing slide distance", async () => {
    const body = await humanFixtureBody("m-average");
    const rope = ropeProp(6);
    const standingCtx = motionActionContext(
      body,
      {
        kind: "descend" as const,
        style: "fastSlide" as const,
        rope: "rope",
        line: "line",
        distance: 0.4,
      },
      { props: [rope] },
    );
    assert.throws(
      () => prepareRopeFastSlide(standingCtx, standingCtx.params),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "base",
    );

    const climbCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 1.0 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [rope] },
    );
    const climbed = upright(climbCtx, climbCtx.params);
    const lockPose = climbed.pose(climbed.end);
    const lineSupport = {
      kind: "prop" as const,
      subject: "rope",
      affordance: "line",
      carries: false,
    };
    const baseHanging = motionActionContext(
      body,
      {
        kind: "descend" as const,
        style: "fastSlide" as const,
        rope: "rope",
        line: "line",
        distance: 0,
      },
      {
        pose: lockPose,
        base: { kind: "hanging" },
        props: [rope],
        supports: [
          { part: "leftHand", kind: "bear", support: lineSupport },
          { part: "rightHand", kind: "bear", support: lineSupport },
          { part: "leftFoot", kind: "plant", support: lineSupport },
          { part: "rightFoot", kind: "plant", support: lineSupport },
        ],
      },
    );
    assert.throws(
      () => prepareRopeFastSlide(withRestingRope(baseHanging), baseHanging.params),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "distance",
    );
    assert.throws(
      () =>
        prepareRopeFastSlide(withRestingRope(baseHanging, false), {
          ...baseHanging.params,
          distance: 0.3,
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "line",
    );
    assert.throws(
      () =>
        prepareRopeFastSlide(withRestingRope(baseHanging, true), {
          ...baseHanging.params,
          distance: 4.5,
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "distance",
    );
  });
});
