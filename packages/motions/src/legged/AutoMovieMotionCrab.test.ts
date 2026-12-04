import type { IAutoMovieMotionCycle } from "@automovie/interface";
import { AutoMovieMotionCrab } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const clock: AutoMovieMotionCrab.IAlternatingTetrapod = {
  pairs: [
    { left: "L1", right: "R1" },
    { left: "L2", right: "R2" },
    { left: "L3", right: "R3" },
    { left: "L4", right: "R4" },
  ],
  start: 3,
  end: 5,
  frequency: 1,
  duty: 0.5,
};
const wave: AutoMovieMotionCrab.IMetachronal = {
  ...clock,
  duty: 0.75,
  lag: 0.125,
  opposition: 0.375,
  offset: 0.125,
  frequency: 2,
};

describe("AutoMovieMotionCrab.alternatingTetrapod", () => {
  test("hands support to the opposite group halfway through each stride", () => {
    const result = AutoMovieMotionCrab.alternatingTetrapod(clock);
    assert.ok(result.success, !result.success ? result.fix : undefined);
    const stride: IAutoMovieMotionCycle.IPlanned = result.value;
    const feet = stride.footfalls(3);
    assert.equal(stride.name, "stride");
    assert.deepEqual(
      feet.filter((foot) => foot.touchdown === 0).map((foot) => foot.effector),
      ["R1", "L2", "R3", "L4"],
    );
    assert.deepEqual(
      feet.filter((foot) => foot.touchdown === 0.5).map((foot) => foot.effector),
      ["L1", "R2", "L3", "R4"],
    );
    assert.ok(feet.every((foot) => foot.duty === 0.5));
    assert.deepEqual([stride.when(0.5), stride.when(1.5)], [3.5, 4.5]);
  });
});

describe("AutoMovieMotionCrab.metachronal", () => {
  test("delays successive pairs and places the wave on the offset film clock", () => {
    const result = AutoMovieMotionCrab.metachronal(wave);
    assert.ok(result.success, !result.success ? result.fix : undefined);
    const stride: IAutoMovieMotionCycle.IPlanned = result.value;
    // The hind left lands at phase zero. Each pair toward the front starts
    // 1/8 turn later, and its right foot follows 3/8 turn after its left.
    const expected: readonly IAutoMovieMotionCycle.IFootfall[] = [
      { effector: "L1", touchdown: 0.375, duty: 0.75 },
      { effector: "R1", touchdown: 0.75, duty: 0.75 },
      { effector: "L2", touchdown: 0.25, duty: 0.75 },
      { effector: "R2", touchdown: 0.625, duty: 0.75 },
      { effector: "L3", touchdown: 0.125, duty: 0.75 },
      { effector: "R3", touchdown: 0.5, duty: 0.75 },
      { effector: "L4", touchdown: 0, duty: 0.75 },
      { effector: "R4", touchdown: 0.375, duty: 0.75 },
    ];
    assert.deepEqual(stride.footfalls(3.125), expected);
    assert.equal(stride.when(0.375), 3.125);
    assert.deepEqual([stride.turns(6), stride.turns(2)], [4.125, 0.125]);
    assert.deepEqual([stride.period(6), stride.period(2)], [Infinity, Infinity]);
    assert.equal(stride.phase(3.125), 0.375);
  });

  test("admits opposition below a full turn and refuses the full turn", () => {
    assert.equal(
      AutoMovieMotionCrab.metachronal({ ...wave, opposition: 0.999 }).success,
      true,
    );
    const result = AutoMovieMotionCrab.metachronal({ ...wave, opposition: 1 });
    assert.ok(!result.success);
    assert.equal(result.axis, "opposition");
  });
});
