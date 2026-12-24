import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCourt } from "./AutoMovieMotionHumanCourt";

/**
 * rimHand places the named hand on the ring of the named hoop's rim opening at
 * the given radius and follows a moving rim; paired palms sit an eighth of the
 * ring, 45 degrees, either side of where a lone palm meets it, the left on the
 * greater share.
 */
test("court rimHand places the hand on the hoop's rim opening, paired palms 45 degrees apart", (): void => {
  const hoop = "hoop";
  const radius = 0.23;
  const single = AutoMovieMotionHumanCourt.rimHand(hoop, radius, "right", 1);
  const left = AutoMovieMotionHumanCourt.rimHand(hoop, radius, "left", 2);
  const right = AutoMovieMotionHumanCourt.rimHand(hoop, radius, "right", 2);
  for (const [goal, side] of [
    [single, "right"],
    [left, "left"],
    [right, "right"],
  ] as const) {
    assert.deepEqual(goal.effector, { type: "hand", side }, "the named hand");
    assert.equal(goal.track, "live", "the goal follows a moving rim");
    assert.ok(goal.target.type === "ring", "the goal is a ring");
    assert.deepEqual(goal.target.of, { type: "site", entity: hoop, site: "rimOpening" });
    assert.equal(goal.target.radius, radius);
  }
  assert.ok(
    single.target.type === "ring" &&
      left.target.type === "ring" &&
      right.target.type === "ring",
  );
  assert.equal(left.target.share - single.target.share, 1 / 8);
  assert.equal(single.target.share - right.target.share, 1 / 8);
});

test("court rimHand takes another place on the ring from the author", (): void => {
  const goal = AutoMovieMotionHumanCourt.rimHand("hoop", 0.23, "left", 1, 0.5);
  assert.ok(goal.target.type === "ring");
  assert.equal(goal.target.share, 0.5);
});
