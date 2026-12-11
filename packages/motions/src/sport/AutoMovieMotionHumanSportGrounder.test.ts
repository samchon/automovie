import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieMotionHumanBaseball } from "@automovie/interface";

import { AutoMovieMotionHumanIntercept } from "../authoring/AutoMovieMotionHumanIntercept";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";

/**
 * The fielding pose presents the non-throwing hand at a live ball's cue.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The throw and baseball identify one live reception from the crouch.
 * @evidence contracts/development/testing.md#behavioral-verification The public baseball template delegates interception and capture on the fitted base.
 * @evidence contracts/development/testing.md#independent-expectations The capture belongs to the glove hand of the stated right-hand thrower and shares the ready cue.
 */
test("fields an anchored ball with the opposite hand at the ready cue", async () => {
  const body = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanBaseball.IParams = {
    kind: "groundBall",
    hold: 0.4,
    grounder: { partner: "hit", ball: "baseball" },
  };
  const context = motionActionContext(body, params);
  const solve = vi.spyOn(AutoMovieMotionHumanIntercept, "solve").mockImplementation((_, request) => ({
    time: request.end,
    point: { x: 0.07, y: 0.06, z: 0.4 },
    velocity: { x: 0, y: 0, z: -1.2 },
    side: "left",
    reach: 0.3,
    width: 0.073,
    defaults: [],
    variations: [],
  }));
  const take = vi.spyOn(AutoMovieMotionHumanIntercept, "take").mockReturnValue(prepareHumanPart({}));
  try {
    const plan = AutoMovieMotionHumanSport.baseball({
      ...context,
      dominance: { hand: "right", foot: "right" },
    });
    const ready = plan.events.find(({ name }) => name === "ready");
    assert.ok(ready);
    assert.equal(plan.decisive, "ready");
    assert.equal(solve.mock.lastCall?.[0].beneath?.length, 2);
    assert.deepEqual(solve.mock.lastCall?.[1], {
      prop: "baseball", sides: ["left"], anchor: "hit", start: 0,
      end: ready.time, time: ready.time, reachAxis: "partner",
    });
    assert.equal(take.mock.lastCall?.[1].time, "ready");
    assert.equal(take.mock.lastCall?.[1].meeting.time, ready.time);
  } finally {
    solve.mockRestore();
    take.mockRestore();
  }
});
