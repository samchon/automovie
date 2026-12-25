import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  origin: Vector,
): AutoMoviePhysicsImpact.IAfter {
  const [{ origin: own, linear, angular }] = source.links;
  const rates: Float64Array = (prepared?.rates ?? readFreedomRates(source)).slice();
  let turned: Vector = V.create();
  let moved: Vector = V.create();
  for (
    const [at, { freedom, turn, way }] of
    (prepared?.movements ?? []).entries()
  ) {
    const change: number = prepared?.change[at] ?? 0;
    if (freedom >= 0) rates[freedom] += change;
    else {
      turned = V.addScaled(turned, turn, change);
      moved = V.addScaled(moved, way, change);
    }
  }
  const still: boolean = !(prepared?.change.some((change) => change !== 0) ??
    false);
  return {
    linear: still
      ? linear
      : V.add(linear, V.add(moved, V.cross(turned, V.subtract(own, origin)))),
    angular: still ? angular : V.addScaled(angular, turned, Math3.degrees(1)),
    rates: rates.map((rate, freedom) => (source.freedoms[freedom].turns
      ? Math3.degrees(rate)
      : rate)),
  };
}
