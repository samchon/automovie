import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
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
      : Math.max(0, clearance - (points.length > 1 ? cords[cord]!.radius : radii[item]!));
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
    const { distance, pointB, normal } = hit;
    return {
      ...hit,
      distance: distance - gap,
      pointB: {
        x: pointB.x - normal.x * gap,
        y: pointB.y - normal.y * gap,
        z: pointB.z - normal.z * gap,
      },
    };
  });
}
