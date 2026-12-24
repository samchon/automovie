import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import { DORMAND_PRINCE_COUPLING as COUPLING } from "../motion-trajectory/integration/DORMAND_PRINCE_COUPLING";
import { DORMAND_PRINCE_DENSE_WEIGHTS as DENSE } from "../motion-trajectory/integration/DORMAND_PRINCE_DENSE_WEIGHTS";
import { DORMAND_PRINCE_ERROR_WEIGHTS as MISS } from "../motion-trajectory/integration/DORMAND_PRINCE_ERROR_WEIGHTS";
import { DORMAND_PRINCE_NODES as NODES } from "../motion-trajectory/integration/DORMAND_PRINCE_NODES";
import type { ISystem } from "./ISystem";

/** Greatest number of steps: a minute at a thousand a second. */
const MOST: number = 65_536;

/** Shares of a step by which the next one may shrink and grow, and what is kept in reserve. */
const [LEAST, GREATEST, SAFE]: readonly [number, number, number] = [
  0.2, 5, 0.9,
];

/**
 * Follow a system over time by steps whose error is measured, and give it as a curve of
 * the fourth order between them.
 *
 * No step reaches over a second at which the law jumps.
 *
 * @reference Dormand and Prince, Journal of Computational and Applied Mathematics 6, 1980.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 1993, sections
 *   II.4 to II.6, with the curve of their `DOPRI5`.
 */
export function integrateSystem(
  { start, end, state, knots, rate, error, limit }: ISystem,
): ISystem.IPath {
  const size: number = state.length;
  const steps: IStep[] = [];
  const marks: readonly number[] = [
    ...knots.filter((knot) => knot > start && knot < end),
    end,
  ];
  let now: number = start;
  let own: Float64Array = state.slice();
  let next: number = end - start;
  let mark: number = 0;
  const stages: readonly Float64Array[] = NODES.map(
    () => new Float64Array(size),
  );
  const read = (second: number, out: Float64Array): void => {
    let [low, high]: [number, number] = [0, steps.length - 1];
    if (high < 0) return void out.set(own);
    while (low < high) {
      const middle: number = (low + high + 1) >> 1;
      if (steps[middle].from <= second) low = middle;
      else high = middle - 1;
    }
    const { from, length, parts: [a, b, c, d, e] } = steps[low];
    const share: number = Math.min(1, Math.max(0, (second - from) / length));
    const rest: number = 1 - share;
    for (let k: number = 0; k < size; ++k)
      out[k] = a[k] + share * (b[k] +
      rest * (c[k] +
      share * (d[k] +
      rest * e[k])));
  };

  for (let tries: number = 0; now < end; ++tries) {
    if (tries >= MOST) return { end: now, done: false, read };
    rate(now, own, stages[0]);
    const most: number = limit ? limit(now, own, stages[0]) : Infinity;
    if (most <= 0) return { end: now, done: true, read };
    while (marks[mark] <= now) ++mark;
    const room: number = marks[mark] - now;
    const length: number = Math.min(next, most, room);
    // A step that nearly reaches the mark takes the rest of it along.
    const to: number = length * 1.01 >= room && most > room
      ? marks[mark]
      : now + length;
    const span: number = to - now;
    const before: number = Math3.adjacentFloat64(marks[mark], false);
    const after: Float64Array = new Float64Array(size);
    for (let stage: number = 1; stage < NODES.length; ++stage) {
      for (let k: number = 0; k < size; ++k) {
        let sum: number = 0;
        for (let part: number = 0; part < stage; ++part)
          sum += COUPLING[stage][part] * stages[part][k];
        after[k] = own[k] + span * sum;
      }
      rate(Math.min(now + NODES[stage] * span, before), after, stages[stage]);
    }
    const miss: Float64Array = own.map(
      (_, k) => span * stages.reduce((sum, one, stage) => sum + MISS[stage] * one[k], 0),
    );
    const ratio: number = error(miss, span, after);
    const change: number = ratio === 0
      ? GREATEST
      : Math.min(GREATEST, Math.max(LEAST, SAFE * Math3.pow(ratio, -1 / 5)));
    if (!(ratio <= 1)) {
      next = span * (ratio > 1 ? Math.min(1, change) : LEAST);
      if (now + next / 16 === now) return { end: now, done: false, read };
      continue;
    }
    const way: Float64Array = after.map((value, k) => value - own[k]);
    const leave: Float64Array = way.map(
      (value, k) => span * stages[0][k] - value,
    );
    steps.push({
      from: now,
      length: span,
      parts: [
        own,
        way,
        leave,
        way.map((value, k) => value - span * stages[6][k] - leave[k]),
        own.map(
          (_, k) => span * stages.reduce((sum, one, stage) => sum + DENSE[stage] * one[k], 0),
        ),
      ],
    });
    own = after;
    now = to;
    next = span * change;
  }
  return { end: now, done: true, read };
}

/** One step with what its curve needs. */
interface IStep {
  readonly from: number;
  readonly length: number;
  readonly parts: readonly [Float64Array, Float64Array, Float64Array, Float64Array, Float64Array];
}
