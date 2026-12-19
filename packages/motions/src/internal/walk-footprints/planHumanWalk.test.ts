import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { syntheticHumanPlan } from "../test/motions/synthetic/syntheticHumanPlan";

let body: IAutoMovieMotionHumanBody;

beforeAll(async () => {
  body = await humanFixtureBody("m-average");
});

/** Follow partner `b`'s walk `walk`, whose step events are given. */
function follow(events: readonly IAutoMovieMotionEvent[]) {
  const partner: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.part({ events: [...events] }),
    end: 1.5,
    interrupts: {},
  };
  const context = motionActionContext(body, {}, {
    partners: [{ subject: "b", body, plan: syntheticHumanPlan({ duration: 1.5 }) }],
    actions: {
      walk: {
        subject: "b",
        name: "walk",
        family: "walk",
        params: {},
        motion: partner,
        offset: 0,
        entryTime: 0,
        end: 1.5,
      } as never,
    },
  });
  return AutoMovieMotionCompiler.human<"walk">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "stepLocomote", index: 0 }],
    policy: {},
  })(context, {
    timing: { phases: [{ name: "walk", length: 2, fixed: true, event: false }] },
    operands: [
      AutoMovieMotionHumanStep.follow({
        partner: "b",
        anchor: "walk",
        start: "start",
        end: "end",
      }),
    ],
  });
}

const steps = (events: readonly IAutoMovieMotionEvent[]): string[] =>
  events
    .filter(({ name }) => /(?:ToeOff|HeelStrike)\d+$/.test(name))
    .map(({ name }) => name);

describe("planHumanWalk", () => {
  /**
   * Walkers holding hands fall into step, so an entrained walk takes the
   * partner's steps, as many as the partner takes, and none while the partner
   * stands.
   */
  test("an entrained walk takes its partner's steps, and stands while the partner stands", () => {
    const stood = follow([]);
    assert.ok(stood.success, JSON.stringify(stood.success ? null : stood.errors));
    assert.deepEqual(steps(stood.value.events), []);

    const walked = follow([
      { name: "leftToeOff1", time: 0.1 },
      { name: "leftHeelStrike1", time: 0.5 },
      { name: "rightToeOff2", time: 0.6 },
      { name: "rightHeelStrike2", time: 1.0 },
    ]);
    assert.ok(walked.success, JSON.stringify(walked.success ? null : walked.errors));
    assert.equal(steps(walked.value.events).length, 4);
  });
});
