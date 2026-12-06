import type { AutoMovieHumanSide } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkTempoClock } from "./IWalkTempoClock";
import type { IWalkTempoStrike } from "./IWalkTempoStrike";
import { makeWalkTempoClock } from "./makeWalkTempoClock";

test("seeks across a shortened step followed by a stretched step", () => {
  const strikes: readonly IWalkTempoStrike[] = [
    { time: 2, side: "left" },
    { time: 3, side: "right" },
    { time: 5, side: "left" },
  ];
  const calls: Array<[number, number, AutoMovieHumanSide]> = [];
  const clock: IWalkTempoClock | undefined = makeWalkTempoClock(
    strikes,
    (index: number, planned: number, side: AutoMovieHumanSide): number => {
      calls.push([index, planned, side]);
      return index === 0 ? 0.75 : 2.5;
    },
  );
  assert.ok(clock);
  // The rate is symmetric around the midpoint of each individual step.
  const marks: ReadonlyArray<readonly [plan: number, film: number]> = [
    [4, 4],
    [2.5, 2.375],
    [3, 2.75],
    [6, 6.25],
    [2, 2],
    [5, 5.25],
    [1, 1],
    [4, 4],
  ];
  for (const [plan, film] of marks) {
    assert.ok(Math.abs(clock.toPlan(film) - plan) <= 1e-12);
    assert.ok(Math.abs(clock.toFilm(plan) - film) <= 1e-12);
  }
  assert.deepEqual(calls, [[0, 1, "left"], [1, 2, "right"]]);
});

test("needs two strikes before it asks for an interval", () => {
  let calls: number = 0;
  assert.equal(
    makeWalkTempoClock([{ time: 2, side: "left" }], (): number => ++calls),
    undefined,
  );
  assert.equal(calls, 0);
});
