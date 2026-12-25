import { AutoMovieGeometryMath } from "@automovie/geometry";

function signedCubeRoot(value: number): number {
  return value === 0
    ? 0
    : value < 0
      ? -AutoMovieGeometryMath.pow(-value, 1 / 3)
      : AutoMovieGeometryMath.pow(value, 1 / 3);
}

/**
 * Convert an opaque `#rrggbb` sRGB hex colour into Oklab `[L, a, b]`.
 *
 * @reference [Oklab](https://bottosson.github.io/posts/oklab/): the D65 linear sRGB to Oklab matrices
 */
export function srgbHexToOklab(hex: string): [number, number, number] {
  const { r, g, b } = AutoMovieGeometryMath.srgbHexToLinearColor(hex);
  const l: number = signedCubeRoot(
    0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
  );
  const m: number = signedCubeRoot(
    0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
  );
  const s: number = signedCubeRoot(
    0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
  );
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}
