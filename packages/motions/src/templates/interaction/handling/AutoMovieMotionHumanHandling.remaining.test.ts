import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";

const location = here();

/** Nothing takes over from a pick-up between the closing of the hand and the clearing of the support. */
test("handling pickUpCuts lets any action in before the grip and after the lift, with the grip kept", (): void => {
  const rows = (carrier?: boolean) => {
    const cuts = AutoMovieMotionHumanHandling.pickUpCuts(carrier);
    assert.deepEqual(Object.keys(cuts), ["any"]);
    return (cuts.any ?? []).map(({ window, keep }) => [window.start, window.end, keep?.[0]]);
  };
  assert.deepEqual(rows(), [[0, "gripClosed", undefined], ["lifted", 1, "grip"]]);
  assert.deepEqual(rows(true), [[0, "gripClosed", undefined], ["gripClosed", 1, "grip"]]);
});

/** Nothing takes over from a set-down while the hand still holds. */
test("handling putDownCuts lets any action in once the hand lets go", (): void => {
  assert.deepEqual(AutoMovieMotionHumanHandling.putDownCuts(), {
    any: [{ window: { start: "release", end: 1 }, kind: "inertialize", entry: 0 }],
  });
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
