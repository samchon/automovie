import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Find the friction of a stream along a surface, for each square metre and each metre per
 * second.
 *
 * It is that of a smooth plate: of a layer without swirls, or with them behind the place
 * where it changes at a Reynolds number of 5e5. The greater of both holds.
 *
 * @param speed Speed of the surface along itself against the stream, metres per second.
 * @param extent Length of the solid along that way, metres.
 * @reference Schlichting, Boundary-Layer Theory, 7th edition, 1979, chapters 7 and 21:
 *   `1.328 / √Re` of Blasius and `0.074 / Re^(1/5) - 1700 / Re` of Prandtl.
 */
export function rubSkin(
  speed: number,
  extent: number,
  density: number,
  viscosity: number,
): number {
  if (viscosity === 0 || speed === 0 || extent === 0) return 0;
  const reynolds: number = (density * speed * extent) / viscosity;
  const calm: number = 1.328 / Math.sqrt(reynolds);
  const share: number = reynolds < MIXED
    ? calm
    : Math.max(calm, 0.074 / Math3.pow(reynolds, 0.2) - 1700 / reynolds);
  return 0.5 * density * share * speed;
}

/** Reynolds number above which the friction of a mixed layer may be the greater one. */
const MIXED: number = 4e5;
