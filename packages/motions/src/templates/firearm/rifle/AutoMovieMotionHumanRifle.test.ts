import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanRifle } from "./AutoMovieMotionHumanRifle";

/** A line volley declares its drum, command orders and seeded misfire draw. */
test("rifle prepareVolleyTrack declares drum, orders and drawn misfires", (): void => {
  const orders = [{ order: "ready", start: 1 }, { order: "present", start: 2 }] as never;
  const track = AutoMovieMotionHumanRifle.prepareVolleyTrack({
    bpm: 100,
    beats: 8,
    drumStart: 0.5,
    meter: 4,
    orders,
    soldiers: ["a", "b"],
    misfireCount: 1,
    seed: "volley",
  });
  assert.equal(track.drum.type, "beats");
  if (track.drum.type === "beats") {
    assert.equal(track.drum.beats.bpm, 100);
    assert.equal(track.drum.beats.count, 8);
  }
  assert.deepEqual(track.commands, { type: "orders", orders });
  assert.equal(track.misfires.type, "drawn");
  if (track.misfires.type === "drawn") {
    assert.equal(track.misfires.count, 1);
    assert.equal(track.misfires.seed, "volley");
    assert.deepEqual(track.misfires.among, ["a", "b"]);
  }
});
