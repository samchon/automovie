import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import { difference } from "./difference";

/** Divide an absolute displacement by a lower bound on elapsed phase. */
export function rate(from: number, to: number, a: number, b: number): number {
  if (from === to) return 0;
  const travel = difference(from, to);
  const span = -upperSum(a, -b);
  if (!(span > 0) || travel === Infinity) return Infinity;
  if (span === 1) return travel;
  const speed = travel / span;
  if (speed === Infinity) return Infinity;
  const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[speed, span], [-travel]]);
  return sign === 0 || sign === 1 ? speed : next(speed);
}

function next(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(value, true);
}
