import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts",
  line: 9,
  column: 3,
};

/** pickUpCuts returns a fresh copy of the pickup cut table. */
test("handling pickUpCuts returns a fresh pickup cut table", (): void => {
  const first = AutoMovieMotionHumanHandling.pickUpCuts();
  const second = AutoMovieMotionHumanHandling.pickUpCuts();
  assert.notEqual(first, second);
  assert.ok(Object.keys(first).length > 0);
  assert.deepEqual(first, second);
});

/** putDownCuts returns a fresh copy of the put-down cut table. */
test("handling putDownCuts returns a fresh put-down cut table", (): void => {
  const first = AutoMovieMotionHumanHandling.putDownCuts();
  const second = AutoMovieMotionHumanHandling.putDownCuts();
  assert.notEqual(first, second);
  assert.ok(Object.keys(first).length > 0);
  assert.deepEqual(first, second);
});

/** drawFromCarrier refuses a draw when the carrier and held object are not staged. */
test("handling drawFromCarrier refuses an unstaged carrier draw", (): void => {
  const play = AutoMovieMotionHumanHandling.drawFromCarrier({
    prop: "sword",
    hand: "right",
    from: { prop: "scabbard", point: "seat", aperture: "mouth", slider: "draw", slide: "blade" },
  });
  const prepared = motionSession().motion.author.prepare({
    type: "performance",
    id: "draw-unstaged",
    location,
    performers: [humanPerformer(location, "a", [play])],
  });
  assert.equal(prepared.success, false);
  assert.ok(prepared.errors.length > 0);
});

/** harp declares the authored open-string passage on the harp. */
test("handling harp declares the authored passage on the harp", (): void => {
  const play = AutoMovieMotionHumanHandling.harp({
    prop: "harp",
    notes: [{ pitch: 69, time: 0, duration: 0.4 }],
    duration: 1,
  });
  const score = play.binding?.operands?.score;
  assert.ok(score?.type === "voice");
  assert.deepEqual(score.props.instrument, { type: "strings", prefix: "string", prop: "harp" });
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});

/** play declares the authored score on the instrument. */
test("handling play declares the authored score on the instrument", (): void => {
  const play = AutoMovieMotionHumanHandling.play({
    instrument: { type: "keys", prefix: "key", prop: "piano", travel: 0.01, zero: 60 },
    notes: [{ pitch: 60, time: 0, duration: 0.4 }],
    duration: 1,
  });
  const score = play.binding?.operands?.score;
  assert.ok(score?.type === "voice");
  assert.equal(play.law.policy?.decisive, "play");
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
});

/** putDownAperture refuses to seat a prop through an unstaged receptacle. */
test("handling putDownAperture refuses an unstaged receptacle", (): void => {
  const play = AutoMovieMotionHumanHandling.putDownAperture({
    prop: "sword",
    hand: "right",
    onto: { prop: "scabbard", aperture: "mouth", point: "seat" },
    releaseSeconds: 0.2, retreat: 0.05,
  });
  const prepared = motionSession().motion.author.prepare({
    type: "performance",
    id: "aperture-unstaged",
    location,
    performers: [humanPerformer(location, "a", [play])],
  });
  assert.equal(prepared.success, false);
  assert.ok(prepared.errors.length > 0);
});
