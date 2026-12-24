import type { IAutoMovieVector3 } from "@automovie/interface";

import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { comeToRest } from "./comeToRest";
import { measureApart } from "./measureApart";
import { stopState } from "./stopState";

/**
 * Tell of a rest that stands and is not held there, as a cord laid evenly over a smooth post.
 *
 * The weight is tilted a little, by so much that all of the scene turned with it would move by
 * the tolerance. What is held goes a little to the side. What only stands goes away, and where to
 * nobody has told.
 *
 * @param span What holds at the rest.
 * @param longest Seconds after which nothing has settled.
 * @param budget Operations that are left. They are counted down. Without enough of them nothing is
 *   told here, because the movement behind it then names what is missing.
 * @reference Koiter, On the stability of elastic equilibrium, 1945: how a small fault of the
 *   load tells whether an equilibrium is stable. Without a weight there is nothing to tilt.
 */
export function checkStability(
  one: ILooseCase,
  span: ILooseSpan,
  rest: ILooseState,
  start: number,
  longest: number,
  budget: { left: number },
): void {
  const { props, rigids, distance } = one;
  const { x, y, z }: IAutoMovieVector3 = props.gravity;
  const weight: number = Math.sqrt(x * x + y * y + z * z);
  if (!(weight > 0)) return;

  const [least, most]: [number[], number[]] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  function reach(all: Float64Array, at: number, wide: number): void {
    for (let axis: number = 0; axis < 3; ++axis) {
      least[axis] = Math.min(least[axis], all[at + axis] - wide);
      most[axis] = Math.max(most[axis], all[at + axis] + wide);
    }
  }
  for (let at: number = 0; at < rest.places.length; at += 3)
    reach(rest.places, at, 0);
  for (const [number, { reach: wide }] of rigids.entries())
    reach(rest.rigids, STATE * number, wide);
  const size: number = Math.sqrt(
    least.reduce((sum, value, axis) => sum + (most[axis] - value) ** 2, 0),
  );

  const [a, b, c]: readonly number[] = [x / weight, y / weight, z / weight];
  // The axis that lies farthest off the weight gives the first direction across it.
  const [u, v, w]: readonly number[] = Math.abs(a) <= Math.abs(b) && Math.abs(a) <= Math.abs(c)
    ? [0, -c, b]
    : Math.abs(b) <= Math.abs(c)
      ? [c, 0, -a]
      : [-b, a, 0];
  const across: readonly number[] = [
    u + ASIDE * (b * w - c * v),
    v + ASIDE * (c * u - a * w),
    w + ASIDE * (a * v - b * u),
  ];
  const push: number = (weight *
    distance) /
    size /
    Math.sqrt(across[0] ** 2 + across[1] ** 2 + across[2] ** 2);
  const tilted: ILooseCase = {
    ...one,
    report: one.report.open(),
    props: {
      ...props,
      gravity: {
        x: x + push * across[0],
        y: y + push * across[1],
        z: z + push * across[2],
      },
    },
  };
  const from: ILooseState = {
    ...stopState(one, rest, start),
    rest: rest.places,
    rigidsRest: rest.rigids,
    since: start,
  };
  const found = comeToRest(tilted, span, from, start, longest, budget);
  if (budget.left < 0) return;
  const far: number = measureApart(one, found.state, rest);
  if (found.moves === null && far <= FAR * distance) return;
  one.report.tell(
    "undecided",
    far,
    `a rest that moves by at most ${FAR * distance} metres when the weight tilts by ${distance / size} radians`,
    `At second ${start} the loose parts stand where nothing holds them: a weight that tilts by ${distance / size} radians moves them by ${far} metres. They begin there.`,
    "Give the state at the begin, or something that holds them, as friction does.",
  );
}

/**
 * Tolerances by which the place of rest may move. Something that hangs freely moves by one at
 * most. A load that is a share `p` of the one that makes it buckle lets it move `1 / (1 - p)`
 * times as far, so what is nearer to that load than a quarter is told too.
 */
const FAR: number = 4;

/** Share of the second direction across the weight. It is no simple number, so no edge or axis of a scene lies in both. */
const ASIDE: number = 0.6180339887498949;
