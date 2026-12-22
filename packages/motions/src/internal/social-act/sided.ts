import type { AutoMovieHumanSide } from "@automovie/interface";

/** The left or right one of a paired body region. */
export function sided<Region extends string>(
  region: Region, side: AutoMovieHumanSide,
): `${Region}Left` | `${Region}Right` {
  return side === "left" ? `${region}Left` : `${region}Right`;
}
