import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCrab } from "./AutoMovieMotionCrab";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";
import { strideFootfalls } from "../../../internal/test/motions/entity/strideFootfalls";

const PAIRS = [
  { left: "frontLeft", right: "frontRight" },
  { left: "secondLeft", right: "secondRight" },
  { left: "thirdLeft", right: "thirdRight" },
  { left: "hindLeft", right: "hindRight" },
] as const;

/** Alternating crab groups land neighbouring and opposite feet half a stride apart. */
test("alternatingTetrapod lands every other foot around the body half a stride before the rest", (): void => {
  for (const [frequency, duty] of [[2, 0.5], [5, 0.6]] as const)
    assert.deepEqual(
      strideFootfalls(AutoMovieMotionCrab.alternatingTetrapod({ start: 0, end: 2, frequency, duty, pairs: PAIRS })),
      {
        period: 1 / frequency,
        feet: {
          frontRight: [0, duty], secondLeft: [0, duty], thirdRight: [0, duty], hindLeft: [0, duty],
          frontLeft: [0.5, duty], secondRight: [0.5, duty], thirdLeft: [0.5, duty], hindRight: [0.5, duty],
        },
      },
    );
  assert.equal(playMovement(AutoMovieMotionCrab.alternatingTetrapod({
    start: 0, end: 2, frequency: 0, duty: 0.5, pairs: PAIRS,
  })).success, false);
});

/** A metachronal wave lands each pair ahead of the pair behind it. */
test("metachronal lands the hind pair first and each pair ahead a lag later, its right foot after its left", (): void => {
  for (const [lag, opposition, duty] of [[0.25, 0.5, 0.5], [0.2, 0.4, 0.7]] as const) {
    const { period, feet } = strideFootfalls(AutoMovieMotionCrab.metachronal({
      start: 0, end: 2, frequency: 2, duty, lag, opposition, pairs: PAIRS,
    }));
    assert.equal(period, 0.5);
    [...PAIRS].reverse().forEach(({ left, right }, ahead) => {
      for (const [foot, touchdown] of [[left, ahead * lag], [right, ahead * lag + opposition]] as const) {
        const [landed, stood] = feet[foot]!;
        assert.ok(Math.abs(landed - touchdown % 1) <= 1e-6 && Math.abs(stood - duty) <= 1e-6, `${foot} lands at ${landed} for ${stood}`);
      }
    });
  }
  // A foot that is always up or always down makes no stride.
  assert.equal(playMovement(AutoMovieMotionCrab.metachronal({
    start: 0, end: 2, frequency: 2, duty: 1.5, lag: 0.25, opposition: 0.5, pairs: PAIRS,
  })).success, false);
});
