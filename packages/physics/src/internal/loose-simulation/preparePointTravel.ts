import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { boundPointWay } from "./boundPointWay";

/**
 * Bound a point's displacement from its start relative to a translating solid.
 * The acceleration bounds apply to one cubic each. A turn or an interior
 * knot requires the general motion bound from prepareNearing instead.
 */
export function preparePointTravel(
  one: ILooseCase,
  before: Pick<ILooseState, "places" | "speeds">,
  after: Pick<ILooseState, "places" | "speeds">,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  start: number,
  finish: number,
): {
  readonly bow: (solid: number, point: number) => number;
  readonly travel: (solid: number, point: number) => number;
} {
  const length: number = upperSum(finish, -start);
  const square: number = upperProduct(length, length);
  const bows: (number | undefined)[] = [];
  const slides: (number | undefined)[] = [];
  // A twice differentiable path departs from its chord by at most
  // h² max|x''|/8. Use this only in axes translating on one cubic.
  function bowOf(solid: number, point: number): number {
    const mover: number = one.carriers[solid];
    if (mover < 0) return Infinity;
    if (slides[mover] === undefined) {
      const { move } = one.movers[mover];
      const split = listFrameSeconds(move, start, finish).some((t) => t > start && t < finish);
      const bound = split ? null : boundMove(move, start, finish);
      slides[mover] = bound && bound.turning === 0
        ? upperSum(upperProduct(square, upperDiv(bound.acceleration, 8)), upperProduct(8 * SPARE, bound.reach))
        : Infinity;
    }
    if (slides[mover] === Infinity) return Infinity;
    bows[point] ??= upperProduct(square, upperDiv(
      boundPointWay(before, after, point, finish - start).acceleration, 8,
    ));
    return upperSum(bows[point], slides[mover]!);
  }
  return {
    bow: bowOf,
    travel: (solid, point) => {
      const bend = bowOf(solid, point);
      if (!(bend < Infinity)) return Infinity;
      const [first, last] = frames[solid];
      // Round the upper and negated lower endpoint displacements
      // separately, before subtracting the motion of the support.
      const component = (axis: number): number => {
        const i: number = 3 * point + axis;
        const a: number = before.places[i], b: number = after.places[i];
        const c: number = first[axis], d: number = last[axis];
        return Math.max(
          upperSum(upperSum(b, -a), upperSum(c, -d)),
          upperSum(upperSum(a, -b), upperSum(d, -c)),
        );
      };
      return upperSum(upperHypot3(component(0), component(1), component(2)), bend);
    },
  };
}
