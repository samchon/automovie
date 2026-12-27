import type {
  IAutoMovieColor,
  IAutoMovieLightPattern,
} from "@automovie/interface";
import type * as THREE from "three";

import type { ILightPatternSpec } from "./ILightPatternSpec";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";

/**
 * Read a light's JSON-cloneable pattern declaration from `userData`, restoring
 * any `"-0"` negative-zero sentinels survived across `JSON.parse(JSON.stringify(...))`.
 */
export function readLightPatternSpec(
  light: THREE.PointLight | THREE.SpotLight,
): ILightPatternSpec | undefined {
  const raw: unknown = light.userData[LIGHT_PATTERN_SPEC_KEY];
  if (raw === null || typeof raw !== "object") return undefined;
  const encoded: IEncodedSpec = raw as IEncodedSpec;
  if (encoded.hasNegZero !== true)
    return encoded as unknown as ILightPatternSpec;
  const { distribution, picture }: IEncodedPattern = encoded.pattern;
  const decodedPattern: IAutoMovieLightPattern = {
    ...(distribution === undefined
      ? {}
      : {
          distribution: {
            polar: distribution.polar.map(decodeNumber),
            ...(distribution.azimuth === undefined
              ? {}
              : { azimuth: distribution.azimuth.map(decodeNumber) }),
            shares: distribution.shares.map(
              (row: readonly JsonNumber[]): number[] => row.map(decodeNumber),
            ),
          },
        }),
    ...(picture === undefined
      ? {}
      : {
          picture: {
            halfAngle: decodeNumber(picture.halfAngle),
            columns: picture.columns,
            colors: picture.colors.map(
              ({ r, g, b, a, hex }: IEncodedColor): IAutoMovieColor => ({
                r: decodeNumber(r),
                g: decodeNumber(g),
                b: decodeNumber(b),
                a,
                hex,
              }),
            ),
          },
        }),
  };
  return {
    pattern: decodedPattern,
    reach: decodeNumber(encoded.reach),
    baseDecay: decodeNumber(encoded.baseDecay),
  };
}

type JsonNumber = number | "-0";

interface IEncodedColor {
  readonly r: JsonNumber;
  readonly g: JsonNumber;
  readonly b: JsonNumber;
  readonly a: number | null;
  readonly hex: string | null;
}

interface IEncodedPattern {
  readonly distribution?: {
    readonly polar: readonly JsonNumber[];
    readonly azimuth?: readonly JsonNumber[];
    readonly shares: readonly (readonly JsonNumber[])[];
  };
  readonly picture?: {
    readonly halfAngle: JsonNumber;
    readonly columns: number;
    readonly colors: readonly IEncodedColor[];
  };
}

interface IEncodedSpec {
  readonly pattern: IEncodedPattern;
  readonly reach: JsonNumber;
  readonly baseDecay: JsonNumber;
  readonly hasNegZero?: boolean;
}

function decodeNumber(value: JsonNumber): number {
  return value === "-0" ? -0 : value;
}
