import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILooseEndSite } from "./ILooseEndSite";
import type { ILooseReader } from "./ILooseReader";
import { readFrameTurn } from "./readFrameTurn";
import { readSeat } from "./readSeat";

/**
 * Prepare the reading of the axes of a place on points at one second.
 *
 * It is the function by which a movement is played, so a thing that is held here is in one place for both.
 *
 * @param places Three numbers for each point of the request.
 * @param states Thirteen numbers for each rigid body.
 */
export function placeEndSite(
  one: Pick<ILooseReader, "movers" | "rigids" | "shifts">,
  { site, points, root }: ILooseEndSite,
  places: Float64Array,
  states: Float64Array,
  second: number,
  side: "left" | "right" = "right",
): { readonly rotation: IAutoMovieQuaternion; readonly own: Float64Array; readonly place: IPlace } {
  const own: Float64Array = new Float64Array(3 * points.length);
  for (const [at, point] of points.entries())
    own.set(places.subarray(3 * point, 3 * point + 3), 3 * at);
  const [x, y, z, w] = readFrameTurn(readSeat(one, root, states, second, side));
  const rotation: IAutoMovieQuaternion = { x, y, z, w };
  return {
    rotation,
    own,
    place: (speeds, angular) =>
      AutoMovieGeometryLooseSiteOperations.placeLooseSite(site, own, speeds, {
        rotation,
        angular,
      }),
  };
}

/** Tells the site for speeds of its points and a turning speed of the root in degrees per second. `null` where its points tell no attitude. */
type IPlace = (
  speeds: Float64Array,
  angular: IAutoMovieVector3,
) => AutoMovieGeometryLooseSiteOperations.ILooseSitePlace | null;
