import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";
import type { IPrepareHumanAdaptiveKnotsSeededKnots } from "./IPrepareHumanAdaptiveKnotsSeededKnots";
import { prepareHumanSeededKnots } from "./prepareHumanSeededKnots";

// AutoKnots (Vitenti et al. 2024, arXiv:2412.13423) with each evaluation
// continued from a knot before it and the caller's own acceptance besides the
// paper's two criteria.

test("continues each starting knot from the one before and each midpoint from its interval's first knot", () => {
  const times: number[] = [];
  const nears: (number | undefined)[] = [];
  const sine: IPrepareHumanAdaptiveKnotsSeededKnots<number> = prepareHumanSeededKnots<number>({
    start: 0,
    end: Math.PI,
    evaluate: (
      time: number,
      near: IPrepareHumanAdaptiveKnotsPoint<number> | undefined,
    ): IPrepareHumanAdaptiveKnotsPoint<number> => {
      times.push(time);
      nears.push(near?.payload);
      return { values: [Math.sin(time)], payload: time };
    },
    tolerance: { kind: "absolute", absolute: 1e-4 },
  });
  assert.equal(nears[0], undefined);
  for (let i: number = 1; i < 6; ++i) assert.equal(nears[i], times[i - 1]);
  assert.ok(times.length > 6);
  for (let i: number = 6; i < times.length; ++i) {
    const near: number = nears[i]!;
    assert.ok(near < times[i]! && sine.times.includes(near), `${times[i]} continues ${near}`);
    assert.ok(sine.times.some((b: number): boolean => (near + b) / 2 === times[i]));
  }
  assert.deepEqual([...sine.payloads], [...sine.times]);
  // The midpoint criterion bounds the error at the midpoints it reads; the
  // quintics' error varies smoothly between them, so twice the tolerance holds.
  for (let k: number = 0; k <= 1000; ++k) {
    const t: number = (k * Math.PI) / 1000;
    assert.ok(Math.abs(sine.trajectory.position(t)[0]! - Math.sin(t)) <= 2e-4, `at ${t}`);
  }
});

test("runs no sweep past its knot cap and reads each midpoint between its interval's ends", () => {
  let between: boolean = true;
  const capped: IPrepareHumanAdaptiveKnotsSeededKnots<number> = prepareHumanSeededKnots<number>({
    start: 0,
    end: 1,
    evaluate: (time: number): IPrepareHumanAdaptiveKnotsPoint<number> => ({
      values: [time],
      payload: time,
    }),
    tolerance: { kind: "absolute", absolute: 1 },
    accept: (
      middle: IPrepareHumanAdaptiveKnotsPoint<number>,
      left: IPrepareHumanAdaptiveKnotsPoint<number>,
      right: IPrepareHumanAdaptiveKnotsPoint<number>,
    ): boolean => {
      between &&= middle.payload === (left.payload + right.payload) / 2;
      return false;
    },
    // Two full sweeps, 6 + 5 + 10; the third would add 20.
    maxKnots: 21,
  });
  assert.equal(capped.times.length, 21);
  assert.ok(between);
});

test("halves no interval of one ulp", () => {
  let evaluated: number = 0;
  const tight: IPrepareHumanAdaptiveKnotsSeededKnots<undefined> = prepareHumanSeededKnots<undefined>({
    start: 1,
    end: 1 + 5 * Number.EPSILON,
    evaluate: (): IPrepareHumanAdaptiveKnotsPoint<undefined> => {
      ++evaluated;
      return { values: [1], payload: undefined };
    },
    tolerance: { kind: "absolute", absolute: 1 },
    accept: (): boolean => false,
  });
  assert.equal(evaluated, 6);
  assert.equal(tight.times.length, 6);
});
