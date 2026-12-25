import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { recoveryAdmissionFinding } from "../../internal/operation-results/recoveryAdmissionFinding";
import type { IPhotoColorMatch } from "./IPhotoColorMatch";

/**
 * Match opaque sRGB8 pixels against the named colours of any palette, such as
 * hair, horse coats, car paints or fabrics.
 *
 * Prepare the Oklab palette once. The first of equally near colours wins. The
 * nearest color describes the observed light and cannot establish the unlit
 * material.
 *
 * A colour that is no `#rrggbb` is left out with a finding. A palette that then
 * has no colour gives no matcher.
 */
export function preparePhotoColorMatcher<Name extends string>(
  swatches: Readonly<Record<Name, string>>,
): IAutoMovieResult<
  (pixel: Uint8ClampedArray) => IPhotoColorMatch<Name> | null,
  IAutoMovieRecoveryError.IAdmission,
  ((pixel: Uint8ClampedArray) => IPhotoColorMatch<Name> | null) | null
> {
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
    color: Name;
    hex: string;
    lab: [number, number, number];
  }

  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const palette: ISwatch[] = [];
  for (const color of Object.keys(swatches) as Name[]) {
    const hex: string = swatches[color];
    if (/^#[0-9a-f]{6}$/i.test(hex)) palette.push({ color, hex, lab: oklab(hex) });
    else
      errors.push(recoveryAdmissionFinding(
        `$input.swatches[${JSON.stringify(color)}]`,
        hex,
        "An opaque sRGB colour as `#rrggbb`.",
        "The colour cannot be read. It is left out of the palette.",
        "State the colour as `#rrggbb`.",
      ));
  }
  if (palette.length === 0)
    return {
      success: false,
      value: null,
      errors: [...errors, recoveryAdmissionFinding(
        "$input.swatches",
        swatches,
        "At least one colour.",
        "The palette has no colour to match.",
        "Name at least one colour.",
      )],
    };
  const match = (pixel: Uint8ClampedArray): IPhotoColorMatch<Name> | null => {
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
    return { pixel: hex, color: nearest.color, hex: nearest.hex, distance };
  };
  return errors.length > 0
    ? { success: false, value: match, errors }
    : { success: true, value: match };
}
