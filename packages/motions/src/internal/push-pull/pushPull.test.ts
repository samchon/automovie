import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPushPull,
} from "@automovie/interface";

import { releasedCuts } from "../carrier/releasedCuts";
import { drivenCarrierFixture } from "../test/motions/authoring/drivenCarrierFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { pushPull } from "./pushPull";

describe("pushPull", () => {
  test("refuses a stationary drag and a non-positive stationary dwell", async () => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");

    const drag: ReturnType<typeof readMotionFinding> = readMotionFinding(pushPull(
      motionActionContext<IAutoMovieMotionHumanPushPull.IParams>(body, {
        prop: "cart", way: "drag", moves: false, duration: 1,
      }),
    ));
    assert.deepEqual([drag.kind, drag.axis], ["parameter", "way"]);

    const instant: ReturnType<typeof readMotionFinding> = readMotionFinding(pushPull(
      motionActionContext<IAutoMovieMotionHumanPushPull.IParams>(body, {
        prop: "cart", way: "push", moves: false, duration: 0,
      }),
    ));
    assert.deepEqual([instant.kind, instant.axis], ["parameter", "duration"]);
  });

  test("reports an unbounded stationary dwell after the press, behind a missing prop", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
    const params: IAutoMovieMotionHumanPushPull.IParams = {
      prop: prop.subject, way: "push", moves: false, load: "light", duration: Infinity,
    };
    const missing: IAutoMovieMotionError = readMotionFinding(pushPull(motionActionContext(body, params)));
    assert.deepEqual([missing.kind, missing.axis, missing.value], ["affordance", "prop", prop.subject]);
    const unbounded: ReturnType<typeof pushPull> = pushPull(motionActionContext(body, params, { props: [prop] }));
    assert.ok(!unbounded.success);
    assert.equal(unbounded.value, null);
    assert.deepEqual(
      [unbounded.errors[0]!.kind, unbounded.errors[0]!.axis, unbounded.errors[0]!.value],
      ["parameter", "duration", Infinity],
    );
  });

  test("binds the released cuts by identity in both branches", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const front: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
    const stationary: IAutoMovieMotionHumanPrepared = requireMotionValue(pushPull(
      motionActionContext<IAutoMovieMotionHumanPushPull.IParams>(
        body,
        { prop: front.subject, way: "push", moves: false, load: "light", duration: 1.37 },
        { props: [front] },
      ),
    ));
    assert.equal(stationary.interrupts, releasedCuts);
    const rear: IAutoMovieMotionHumanProp = {
      ...front,
      frame: {
        position: { x: 0, y: body.measure.waistHeight, z: -0.15 },
        rotation: front.frame.rotation,
      },
    };
    const moving: IAutoMovieMotionHumanPrepared = requireMotionValue(pushPull(
      motionActionContext<IAutoMovieMotionHumanPushPull.IParams>(
        body,
        { prop: rear.subject, way: "drag", to: { x: 0, y: 0, z: 1 }, load: "light" },
        { props: [rear] },
      ),
    ));
    assert.equal(moving.interrupts, releasedCuts);
  });
});
