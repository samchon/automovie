import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { ILooseSides } from "./ILooseSides";
import { passesSheet } from "./passesSheet";

/**
 * Read which corners of a solid went through an open surface that it cuts.
 *
 * Such a surface has no inside, so a corner tells nothing by its distance. But the pair remembers
 * on which side one of its corners lay before. That corner is followed along its way to the
 * present place, and every other one lies on its side unless the surface passes between both.
 * So the side holds however deep the solid goes in. The corner that lies farthest from the
 * surface is remembered next, because no small error can move it to the other side.
 *
 * With nothing to remember, the solid came from the side to which it reaches farthest.
 *
 * @param places Each corner in the frame of the surface.
 * @param aways Its distance from the surface, metres.
 * @param kept What the pair remembers, or `null`.
 */
export function readSides(
  sheet: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy,
  places: readonly (readonly [number, number, number])[],
  aways: readonly number[],
  kept: ILooseSides.IKept | null,
): ILooseSides {
  const far: number = aways.reduce(
    (best, away, corner) => (away > aways[best] ? corner : best),
    0,
  );
  const known: number = kept ? kept.corner : far;
  const behind: boolean = kept !== null &&
    kept.through !== passesSheet(sheet, kept.foot, places[known]);
  const through: readonly boolean[] = places.map(
    (place) => behind !== passesSheet(sheet, places[known], place),
  );
  return {
    through,
    kept: { corner: far, foot: places[far], through: through[far] },
  };
}
