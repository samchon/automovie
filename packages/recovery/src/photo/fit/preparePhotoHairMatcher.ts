import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHairMatch } from "./IHairMatch";

/**
 * Match an opaque sRGB8 pixel against a caller's hair swatches.
 *
 * Prepare the Oklab palette once. Pass `AutoMovieHumanHairColor.SWATCHES` from
 * the Human package for its display colors. The nearest color describes the
 * observed light and cannot establish the unlit material.
 */
export function preparePhotoHairMatcher(
  swatches: Readonly<Record<AutoMovieHumanHairColor, string>>,
): (pixel: Uint8ClampedArray) => IHairMatch | null {
  /** Björn Ottosson's D65 linear sRGB to Oklab matrices, https://bottosson.github.io/posts/oklab/ */
  function oklab(hex: string): [number, number, number] {
    const { r, g, b } = AutoMovieGeometryMath.srgbHexToLinearColor(hex);
    const l: number = Math.cbrt(
      0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
    );
    const m: number = Math.cbrt(
      0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
    );
    const s: number = Math.cbrt(
      0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
    );
    return [
      0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    ];
  }

  interface ISwatch {
    color: AutoMovieHumanHairColor;
    hex: string;
    lab: [number, number, number];
  }

  const palette: ISwatch[] = (Object.keys(swatches) as AutoMovieHumanHairColor[]).map(
    (color: AutoMovieHumanHairColor): ISwatch => {
      const hex: string = swatches[color];
      return { color, hex, lab: oklab(hex) };
    },
  );
  return (pixel: Uint8ClampedArray): IHairMatch | null => {
    if (pixel.length !== 4 || pixel[3] !== 255) return null;
    const hex: string = "#" + Array.from(pixel.subarray(0, 3),
      (x: number): string => x.toString(16).padStart(2, "0")).join("");
    const [lightness, a, b] = oklab(hex);
    let nearest: ISwatch = palette[0]!;
    let distance: number = Infinity;
    for (const candidate of palette) {
      const [l, u, v] = candidate.lab;
      const d: number = Math.hypot(lightness - l, a - u, b - v);
      if (d < distance) {
        nearest = candidate;
        distance = d;
      }
    }
    return { pixel: hex, color: nearest.color, hex: nearest.hex };
  };
}
