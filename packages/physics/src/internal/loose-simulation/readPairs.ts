import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { lowerSum } from "../clearance/lowerSum";
import { readGapResidual } from "../clearance/readGapResidual";
import { readShiftedGap } from "../clearance/readShiftedGap";
import { shiftGapProjection } from "../clearance/shiftGapProjection";
import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import { placeLooseLinks } from "./placeLooseLinks";
import { readGaps } from "./readGaps";

/**
 * Read how far points and pieces of cords are from solids, beyond what a solid keeps clear.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param near Metres beyond which a lower bound of the distance is enough.
 */
export function readPairs(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  near?: number,
  poses?: Float64Array,
): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  const { links, solids, cords, radii } = one;
  if (!links || pairs.length === 0) return [];
  const requests: AutoMoviePhysicsClearanceReading.IProps["pairs"] = pairs.map((
    { item, points, solid, cord, rule },
  ) => {
    const { clearance } = solids[solid]!;
    // What passes through a solid touches nothing, so it keeps no clearance.
    const gap: number = clearance === 0 || rule.kind === "passes"
      ? 0
      : Math.max(0, upperSum(clearance, -(points.length > 1 ? cords[cord]!.radius : radii[item]!)));
    return { type: "apart", a: solid, b: solids.length + item, gap };
  });
  const readings = readGaps(one, {
    bodies: links,
    places: poses ?? placeLooseLinks(one, places, states, second),
    ...(near === undefined ? {} : { near }),
    pairs: requests,
  });
  if (requests.every(({ gap }) => gap === 0)) return readings;
  // The clearance reader uses the gap only to prune. Shift the distance and
  // the point on the ball together so that the reported witness still fits.
  return readings.map((hit, index) => {
    const { gap } = requests[index]!;
    if (gap === 0) return hit;
    const { item, points, solid, cord } = pairs[index]!;
    const clearance = solids[solid]!.clearance;
    const radius = points.length > 1 ? cords[cord]!.radius : radii[item]!;
    // Pruning required the upper endpoint. FastTwoSum recovers both parts
    // of the actual change in radius, since clearance exceeds radius.
    const shift = clearance - radius;
    const correction = (clearance - shift) - radius;
    const { distance, pointA, pointB, normal, exact } = hit;
    const projection = hit.projection && shift < Infinity
      ? shiftGapProjection(hit.projection, shift, correction)
      : undefined;
    const shifted = projection && readShiftedGap(projection, 0);
    const low = shifted?.near ?? lowerSum(hit.near, -gap);
    const high = shifted?.far ?? upperSum(hit.far, -lowerSum(clearance, -radius));
    const reading: AutoMoviePhysicsClearanceReading.IReading = {
      exact, pointA, normal,
      near: low,
      far: high,
      distance: shifted?.distance ?? Math.max(low, Math.min(high, (distance - shift) - correction)),
      pointB: {
        x: (pointB.x - normal.x * shift) - normal.x * correction,
        y: (pointB.y - normal.y * shift) - normal.y * correction,
        z: (pointB.z - normal.z * shift) - normal.z * correction,
      },
    };
    // A distance that overflowed leaves no residual.
    const isBounded: boolean = reading.distance > -Infinity && reading.distance < Infinity;
    if (!projection || !isBounded) return reading;
    let residual: AutoMoviePhysicsClearanceReading.IReading["residual"];
    return Object.defineProperties(reading, {
      projection: { value: projection },
      residual: {
        enumerable: true,
        get: () => {
          residual ??= readGapResidual(projection, reading.distance);
          return residual;
        },
      },
    });
  });
}
