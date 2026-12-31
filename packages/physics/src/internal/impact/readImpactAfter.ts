import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import { readFreedomRates } from "./readFreedomRates";

/**
 * Read the speeds of one body after all pushes.
 *
 * What no push reached keeps its number to the last bit.
 */
export function readImpactAfter(
  source: AutoMoviePhysicsImpact.IBody,
  prepared: IImpactBody | null,
  origin: IAutoMovieVector3,
): AutoMoviePhysicsImpact.IAfter {
  const [{ origin: own, linear, angular }] = source.links;
  if (prepared === null) {
    if (source.freedoms.length === 0)
      return { linear, angular, rates: new Float64Array(0) };
    const rates: Float64Array = readFreedomRates(source);
    for (let freedom: number = 0; freedom < rates.length; ++freedom)
      if (source.freedoms[freedom]!.turns)
        rates[freedom] = AutoMovieGeometryMath.degrees(rates[freedom]!);
    return { linear, angular, rates };
  }
  const rates: Float64Array = prepared.rates.slice();
  let turned: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  let moved: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  let still: boolean = true;
  for (
    let at: number = 0;
    at < prepared.movements.length;
    ++at
  ) {
    const change: number = prepared.change[at]!;
    if (change === 0) continue;
    still = false;
    const { freedom, turn, way } = prepared.movements[at]!;
    if (freedom >= 0) rates[freedom] += change;
    else {
      turned = AutoMovieGeometryVector3.addScaled(turned, turn, change);
      moved = AutoMovieGeometryVector3.addScaled(moved, way, change);
    }
  }
  for (let freedom: number = 0; freedom < rates.length; ++freedom)
    if (source.freedoms[freedom]!.turns)
      rates[freedom] = AutoMovieGeometryMath.degrees(rates[freedom]!);
  return {
    linear: still
      ? linear
      : AutoMovieGeometryVector3.add(linear, AutoMovieGeometryVector3.add(moved, AutoMovieGeometryVector3.cross(turned, AutoMovieGeometryVector3.subtract(own, origin)))),
    angular: still ? angular : AutoMovieGeometryVector3.addScaled(angular, turned, AutoMovieGeometryMath.degrees(1)),
    rates,
  };
}
