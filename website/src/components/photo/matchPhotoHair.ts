import { AutoMovieCoreMath } from "@automovie/core";
import { HUMAN_HAIR_SWATCHES } from "@automovie/human";
import type { AutoMovieHumanHairColor } from "@automovie/interface";

/** Björn Ottosson's D65 linear sRGB to Oklab matrices, https://bottosson.github.io/posts/oklab/ */
function oklab(hex: string): [number, number, number] {
  const { r, g, b } = AutoMovieCoreMath.srgbHexToLinearColor(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

const palette = (Object.keys(HUMAN_HAIR_SWATCHES) as AutoMovieHumanHairColor[]).map((color) => ({
  color, hex: HUMAN_HAIR_SWATCHES[color], lab: oklab(HUMAN_HAIR_SWATCHES[color]),
}));

export interface IHairMatch {
  pixel: string;
  color: AutoMovieHumanHairColor;
  hex: string;
}

/** Find the nearest apparent hair color for one opaque sRGB8 canvas pixel. */
export function matchPhotoHair(pixel: Uint8ClampedArray): IHairMatch | null {
  if (pixel.length !== 4 || pixel[3] !== 255) return null;
  const hex = "#" + Array.from(pixel.subarray(0, 3), (x) => x.toString(16).padStart(2, "0")).join("");
  const [lightness, a, b] = oklab(hex);
  let nearest = palette[0]!;
  let distance = Infinity;
  for (const candidate of palette) {
    const [l, u, v] = candidate.lab;
    const d = Math.hypot(lightness - l, a - u, b - v);
    if (d < distance) {
      nearest = candidate;
      distance = d;
    }
  }
  return { pixel: hex, color: nearest.color, hex: nearest.hex };
}
