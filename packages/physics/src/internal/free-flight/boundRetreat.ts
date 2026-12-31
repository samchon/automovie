import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSpan } from "./IFlightSpan";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundPrincipal } from "./boundPrincipal";
import { driveBall } from "./driveBall";
import { prepareArc } from "./prepareArc";
import { upperTotal } from "./upperTotal";

/**
 * Exclude a closer approach to a target after it stops. Compare with a
 * straight extension from the last state. One coordinate must already
 * separate the two and keep moving apart throughout the remaining search.
 * A force directed away at the last reading alone cannot establish that.
 */
export function boundRetreat(
  given: IFlightCase,
  target: IAutoMovieStagedCurve,
  { way, to, apart }: Pick<IFlightSpan, "way" | "to" | "apart">,
  until: number,
  distance: number,
): boolean {
  if (!given.body.firm || !given.outside || given.sway?.some((x) => x !== 0) || until === Infinity) return false;
  const shape = new Float64Array(15);
  given.body.read(to, shape);
  if (shape[0] || shape[1] || shape[2]) return false;
  // Only the magnitude of angular acceleration enters the variation
  // width. The least principal inertia works in every attitude.
  const { least: inertia } = boundPrincipal(shape.subarray(6, 12));
  if (!(inertia > 0)) return false;
  const state = new Float64Array(STATE);
  way.read(to, state, "left");
  const at = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, to, "right", at);
  const straight = prepareArc({ state, start: to, end: until, pull: [0, 0, 0], twist: [0, 0, 0] });
  const drive = driveBall(given, inertia, given.outside, straight, to, until);
  if (!drive) return false;
  const h = upperSum(until, -to);
  const { pulling, twisting, pulls } = drive;
  const speed = upperSum(apart.speed, upperProduct(h, 2 * pulling.terms[0]!));
  const turning = upperSum(apart.turning, upperProduct(h, 2 * upperSum(twisting.terms[0]!, twisting.rest)));
  const by = drive.vary({
    place: upperSum(apart.place, upperProduct(h, speed)), speed,
    turn: Math.PI + SPARE, turning,
  });
  // The variation must fit the same speed envelopes used to obtain it.
  if (!(by.pull <= pulling.terms[0]! && by.twist <= upperSum(twisting.terms[0]!, twisting.rest) &&
      speed < Infinity && turning < Infinity)) return false;
  const bend = upperTotal(by.pull, 2 * pulling.rest, upperProduct(SPARE, pulling.terms[0]!),
    upperProduct(upperProduct(h, h), pulling.terms[2]!) / 4);
  for (let k = 0; k < 3; ++k) {
    const x = state[k]!, y = at[k]!, sign = x > y ? 1 : -1;
    const room = upperTotal(distance, given.near, apart.place, upperProduct(4 * SPARE, Math.abs(x) + Math.abs(y)));
    if (Math.abs(x - y) <= room) continue;
    const least = lowerSum(Math.min(sign * pulls[0][k]!, sign * pulls[1][k]!), -bend);
    const loss = upperProduct(h, Math.max(0, -least));
    if (sign * state[7 + k]! > upperSum(apart.speed, loss)) return true;
  }
  return false;
}
