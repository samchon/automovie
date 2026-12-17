import { requireMotionValue } from "../../test/motions/requireMotionValue";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { upright } from "./upright";
import { readMotionFinding } from "../../test/motions/readMotionFinding";

describe("upright", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  /** Compose the course on its own clock, as any caller of the mechanic does. */
  function compose(
    context: IAutoMovieMotionHumanActionContext,
    { phases, base }: IAutoMovieMotionHumanBase.IPreparedRopeTraverse,
  ): IAutoMovieMotionHumanPrepared {
    return requireMotionValue(prepareHumanBaseOnly(context, { clocks: [phases], parts: [base], yields: [] }));
  }

  function verticalRope(length: number): IAutoMovieMotionHumanProp {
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

  test("plans an upright rope climb ending hanging with the 4 rope defaults it uses and refuses an insufficient rope height", async () => {
    const body = await humanFixtureBody("m-average");
    const tallRope = verticalRope(5);
    const climbCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 0.8 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [tallRope] },
    );

    const course = requireMotionValue(upright(climbCtx, climbCtx.params));
    assert.equal(course.base.ends?.kind, "hanging");
    // A climb reports the defaults it uses, in read order; only a descent's
    // landing reads the stand-off and stance.
    assert.deepEqual(
      course.base.defaults.map(({ key }) => key),
      ["rope.beat", "rope.lock", "rope.split", "rope.step"],
    );
    const climbed = compose(climbCtx, course);
    assert.ok(climbed.end > 0);
    assert.equal(climbed.end, course.phases.end);
    assert.equal(climbed.ends?.kind, "hanging");
    assert.equal(climbed.defaults.length, 4);

    const shortRope = verticalRope(1.8);
    const shortCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 0.8 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [shortRope] },
    );
    const short = upright(shortCtx, shortCtx.params);
    assert.equal(readMotionFinding(short).axis, "rise");
    // A refused approach leaves no course for the composer to publish.
    assert.equal(short.value, null);

    // A rope out of arm's reach refuses the grip stance after the floor
    // stance fits: the course keeps that playable prefix on the full clock
    // and claims no terminal state.
    const farCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 0.8 },
      { at: { x: 0, y: 0, z: -1.5 }, yaw: 0, props: [tallRope] },
    );
    const far = upright(farCtx, farCtx.params);
    assert.equal(far.success, false);
    assert.ok(far.value !== null);
    assert.equal(far.value.base.ends, undefined);
    assert.equal(far.value.phases.end, course.phases.end);
  });

  test("plans an upright hand-over-hand descent ending standing and refuses non-positive speed", async () => {
    const body = await humanFixtureBody("m-average");
    const tallRope = verticalRope(5);
    const climbCtx = motionActionContext(
      body,
      { kind: "climb" as const, rope: "rope", line: "line", rise: 0.8 },
      { at: { x: 0, y: 0, z: -0.35 }, yaw: 0, props: [tallRope] },
    );
    const climbed = compose(climbCtx, requireMotionValue(upright(climbCtx, climbCtx.params)));
    // Exact membership matters here. Even a one-ulp short track drops the
    // climber back to the underlying pose on the last frame.
    for (const track of climbed.tracks)
      if (track.type === "posture" || track.type === "goals")
        assert.equal(track.end, climbed.end, track.type);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, climbed);
    const posture: ReturnType<typeof read> = read(climbed.end, [], undefined, climbCtx.entry.posture);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const endPose: ReturnType<typeof display> = display(posture);

    const descendCtx = motionActionContext(
      body,
      { kind: "descend" as const, rope: "rope", line: "line" },
      {
        posture,
        pose: endPose,
        base: { kind: "hanging" },
        props: [tallRope],
      },
    );
    const lowered = requireMotionValue(upright(descendCtx, descendCtx.params));
    assert.equal(lowered.base.ends?.kind, "standing");
    // A descent without a stated bound also reads the default descent speed.
    assert.equal(lowered.base.defaults.at(-1)?.key, "rope.descent");
    // The feet land one at a time, then the hands let go at the end.
    const { phases } = lowered;
    assert.ok(phases.time("floorLeft") < phases.time("floor"));
    assert.ok(phases.time("floor") < phases.end);
    assert.equal(phases.time("release"), phases.end);
    // A stated bound reads no descent default.
    const bounded = requireMotionValue(upright(descendCtx, { kind: "descend", rope: "rope", line: "line", speed: 0.5 }));
    assert.deepEqual(
      bounded.base.defaults.map(({ key }) => key),
      ["rope.beat", "rope.lock", "rope.split", "rope.standOff", "rope.stance", "rope.step"],
    );
    // Entered hands above the rope's top leave no course to descend.
    const above = upright(
      motionActionContext(
        body,
        { kind: "descend" as const, rope: "rope", line: "line" },
        { posture, pose: endPose, base: { kind: "hanging" }, props: [verticalRope(2)] },
      ),
      { kind: "descend", rope: "rope", line: "line" },
    );
    assert.equal(readMotionFinding(above).axis, "line");
    assert.equal(above.value, null);
    const descended = compose(descendCtx, lowered);
    assert.equal(descended.ends?.kind, "standing");
    assert.equal(descended.defaults.length, 7);
    assert.ok(descended.events.some(({ name }) => name === "hand1"));
    assert.ok(descended.events.some(({ name }) => name === "lock2"));
    for (const track of descended.tracks)
      if (track.type === "posture" || track.type === "goals")
        assert.equal(track.end, descended.end, track.type);
    const opening: number | undefined = descended.events.find(({ name }) => name === "onRope")?.time;
    assert.ok(opening !== undefined && opening > 0);
    const descent: typeof read = AutoMovieMotionHumanEvaluator.prepareRead(body, descended);
    const held: IAutoMovieResolvedBones = body.poseResolution.resolveMap(endPose);
    const samples: IAutoMovieResolvedBones[] = [0, opening / 2, opening].map(
      (time) => body.poseResolution.resolveMap(display(descent(time, [], undefined, posture))),
    );
    for (const side of ["left", "right"] as const) {
      const grip: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
        AutoMovieMotionHumanObject.prepareGrip(body, { side });
      const { position }: ReturnType<typeof grip> = grip(held);
      assert.ok(position.y > 2, side);
      for (const sample of samples) assert.deepEqual(grip(sample).position, position, side);
    }

    const refused = readMotionFinding(upright(descendCtx, {
          kind: "descend",
          rope: "rope",
          line: "line",
          speed: 0,
    }));
    assert.equal(refused.axis, "speed");
  });
});
