import type { IAutoMoviePreparationHost, IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanStageFight,
} from "../../index";
import { createHumanActionIntent } from "../human-action-chain/createHumanActionIntent";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { HUMAN_SCHEDULE_CUT_TOLERANCE } from "./HUMAN_SCHEDULE_CUT_TOLERANCE";
import { prepareContactClock } from "./prepare-human-schedule-alignment/prepareContactClock";
import { predictContactStart } from "./prepare-human-schedule-alignment/predictContactStart";

test("checks a moving contact and discards a changed pace or placement", () => {
  // The target recedes at one eighth of hand speed. Starting at s takes
  // 0.25 + s / 8 seconds, so arrival at 2.5 requires s = 2.
  const lead = (s: number): number => 0.25 + s / 8;
  let trials: number = 0;
  let count: number = 0;
  const check = (s: number): number => {
    ++trials;
    assert.ok(Math.abs(s - 2) <= HUMAN_SCHEDULE_CUT_TOLERANCE);
    return lead(s);
  };
  const placed = (): number => count;
  const start: number = predictContactStart(2.5, 0, 30, lead, check, placed);
  assert.ok(Math.abs(start + lead(start) - 2.5) <= HUMAN_SCHEDULE_CUT_TOLERANCE);
  assert.equal(trials, 1);
  assert.equal(predictContactStart(2.5, 0, 30, lead, (s) => check(s) * 2, placed), 2.5);
  assert.equal(predictContactStart(2.5, 0, 30, lead, (s) => {
    ++count;
    return check(s);
  }, placed), 2.5);
  assert.equal(trials, 3);
  assert.equal(predictContactStart(2.5, 2.1, 30, lead, check, placed), 2.5);
  assert.equal(predictContactStart(2.5, 0, 30, () => NaN, check, placed), 2.5);
  assert.equal(trials, 3);
});

test("does not infer the clock of a wrapper from the action name", () => {
  let calls: number = 0;
  const wrapped: typeof AutoMovieMotionHumanStageFight.stageSlap = (context) => {
    ++calls;
    return AutoMovieMotionHumanStageFight.stageSlap(context);
  };
  const intent = createHumanActionIntent("a", {
    name: "stageSlap",
    template: wrapped,
    params: { target: { kind: "person", subject: "b", region: "cheekLeft" } },
  });
  assert.equal(prepareContactClock(intent, []), undefined);
  assert.equal(calls, 0);
});

test("validates the predicted contact once against the intended partner cue", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const still = AutoMovieMotionHumanChain.subject("b").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 1.8, sway: 0 },
    anchor: "mark",
  });
  const touch = AutoMovieMotionHumanChain.subject("a").play({
    name: "stageSlap",
    template: AutoMovieMotionHumanStageFight.stageSlap,
    params: { hand: "right", target: { kind: "person", subject: "b", region: "cheekLeft" } },
  }).sync({ of: "mark", event: "end", align: "ready" });
  const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
  const saved = host.__automovieMotionPhase;
  let trials: number = 0;
  host.__automovieMotionPhase = (phase, actor, name) => {
    if (phase === "alignmentTrial" && actor === "a") ++trials;
    return saved?.(phase, actor, name) ?? (() => undefined);
  };
  try {
    const state: HumanPerformanceState = new HumanPerformanceState(
      {
        seed: "touch-clock",
        performers: ["a", "b"].map((subject: string, i: number) => ({
          subject,
          body,
          at: { x: 0, y: 0, z: i * 0.6 },
          yaw: i * 180,
          proficiency: { type: "level" as const, level: "trained" as const },
        })),
        composition: still.with(touch).node,
      },
      [], [], { provisional: true },
    );
    assert.deepEqual(state.diagnostics.filter(({ severity }) => severity === "error"), []);
    const segment = state.people[0]!.segments[0]!;
    const ready = segment.motion.events.find((cue) => cue.name === "ready");
    assert.ok(ready && Math.abs(segment.offset + ready.time - 1.8) <= HUMAN_SCHEDULE_CUT_TOLERANCE);
    assert.equal(trials, 1);
  } finally {
    if (saved === undefined) delete host.__automovieMotionPhase;
    else host.__automovieMotionPhase = saved;
  }
});
