import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightBody } from "./IFlightBody";
import type { IShapeBound } from "./IShapeBound";
import { boundPrincipal } from "./boundPrincipal";

/**
 * Bound the mass of a body over a time in which its shape has no knot.
 *
 * It is read at the begin, and goes away from there by no more than its rates allow.
 *
 * @returns `null` where the shape moves and nothing bounds how.
 */
export function boundShape(body: IFlightBody, from: number, to: number): IShapeBound | null {
  const rates: ReturnType<NonNullable<IFlightBody["boundRates"]>> | undefined = body.stands(from, to)
    ? STILL
    : body.boundRates?.(from, to);
  if (!rates) return null;
  const shape: Float64Array = new Float64Array(15);
  body.read(from, shape);
  const length: number = upperSum(to, -from);
  const { centre, inertia } = rates;
  const principal: ReturnType<typeof boundPrincipal> = boundPrincipal(shape.subarray(6, 12));
  const changed: number = upperProduct(length, inertia[0]);
  const least: number = Math.max(0, lowerSum(principal.least, -changed));
  const most: number = upperSum(principal.most, changed);
  const light: number = upperDiv(1, least);
  return {
    centre: [upperSum(upperHypot3(shape[0]!, shape[1]!, shape[2]!), upperProduct(length, centre[0])), ...centre],
    least,
    most,
    light,
    tilt: light === Infinity ? Infinity : upperSum(light, -AutoMovieGeometryMath.adjacentFloat64(1 / most, false)),
    inertia,
  };
}

/** The rates of a shape that stands. */
const STILL: ReturnType<NonNullable<IFlightBody["boundRates"]>> = { centre: [0, 0, 0], inertia: [0, 0] };
