import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
} from "../../index";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { HUMAN_SCHEDULE_CUT_TOLERANCE } from "./HUMAN_SCHEDULE_CUT_TOLERANCE";

/**
 * Ruckig 14c9814, TargetCalculator::synchronize, keeps one arrival despite
 * different independent travel times. Here each role starts as its own stand
 * ends. Both need a positive approach before the same contact and release.
 */
test.each([0.4, 0.8])("aligns the clasp after a partner's %s s stand", async (hold: number): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function role(subject: string, partner: string, hold: number): AutoMovieMotionHumanChain {
    return AutoMovieMotionHumanChain.subject(subject)
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold, sway: 0 },
      })
      .play({
        name: "handshake",
        template: AutoMovieMotionHumanExchange.handshake,
        params: { partner },
        anchor: subject + "-shake",
      });
  }
  const first: AutoMovieMotionHumanChain = role("a", "b", 0.6);
  const second: AutoMovieMotionHumanChain = role("b", "a", hold).sync({
    of: "a-shake",
    event: "clasp",
    align: "clasp",
  });
  const state: HumanPerformanceState = new HumanPerformanceState(
    {
      seed: "aligned-clasp",
      performers: ["a", "b"].map((subject: string, i: number) => ({
        subject,
        body,
        at: { x: 0, y: 0, z: i * 0.8 },
        yaw: i * 180,
        proficiency: { type: "level" as const, level: "trained" as const },
      })),
      composition: first.with(second).node,
    },
    [],
    [],
    { provisional: true },
  );
  assert.deepEqual(state.diagnostics.filter(({ severity }) => severity === "error"), []);
  assert.equal(state.meetings.length, 1);
  const { stroke, relax } = state.meetings[0]!.meeting.instants;
  assert.ok(Math.max(0.6, hold) < stroke && stroke < relax);
  for (const [index, start] of [0.6, hold].entries()) {
    const segment: IAutoMovieMotionHumanSegment = state.people[index]!.segments[1]!;
    assert.equal(segment.name, "handshake");
    assert.ok(nclose(segment.entryTime, start, HUMAN_SCHEDULE_CUT_TOLERANCE));
    for (const [name, second] of [["clasp", stroke], ["release", relax]] as const) {
      const event = segment.motion.events.find((cue) => cue.name === name);
      assert.ok(event && event.time > 0, name);
      assert.ok(nclose(segment.offset + event.time, second, HUMAN_SCHEDULE_CUT_TOLERANCE), name);
    }
  }
});
