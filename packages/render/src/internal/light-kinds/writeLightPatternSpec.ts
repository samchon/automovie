import type {
  IAutoMovieColor,
  IAutoMovieLightPattern,
} from "@automovie/interface";
import type * as THREE from "three";

import type { ILightPatternOwner } from "./ILightPatternOwner";
import type { ILightPatternSpec } from "./ILightPatternSpec";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";
import { readLightPatternOwner } from "./readLightPatternOwner";
import { readLightPatternSpec } from "./readLightPatternSpec";
import { sameLightPattern } from "./sameLightPattern";

/**
 * Record or clear a light's JSON-cloneable pattern declaration and physical
 * base decay in `light.userData`.
 *
 * Keeping pure plain data here (with zero store or light references and explicit
 * `"-0"` sentinels for negative zero) preserves declarations bit-accurately
 * across `Object3D.clone()` / `PointLight.copy()` / `SpotLight.copy()` while
 * runtime ownership remains isolated on a non-enumerable symbol.
 */
export function writeLightPatternSpec(
  light: THREE.PointLight | THREE.SpotLight,
  pattern: IAutoMovieLightPattern,
  reach: number,
): void {
  const owner: ILightPatternOwner | undefined = readLightPatternOwner(light);
  const existing: ILightPatternSpec | undefined = readLightPatternSpec(light);
  if (pattern.distribution === undefined && pattern.picture === undefined) {
    if (owner !== undefined) owner.release();
    else if (existing !== undefined) light.decay = existing.baseDecay;
    delete light.userData[LIGHT_PATTERN_SPEC_KEY];
    return;
  }
  const baseDecay: number =
    owner !== undefined
      ? owner.baseDecay
      : existing !== undefined
        ? existing.baseDecay
        : light.decay;
  // A light is written at every second, and its pattern mostly stays.
  if (
    existing !== undefined && Object.is(existing.reach, reach) && Object.is(existing.baseDecay, baseDecay) &&
    sameLightPattern(existing.pattern, pattern)
  )
    return;
  let hasNegZero: boolean = false;
  const encode = (value: number): JsonNumber => {
    if (Object.is(value, -0)) {
      hasNegZero = true;
      return "-0";
    }
    return value;
  };
  const encodedPattern: Record<string, unknown> = {
    ...(pattern.distribution === undefined
      ? {}
      : {
          distribution: {
            polar: pattern.distribution.polar.map(encode),
            ...(pattern.distribution.azimuth === undefined
              ? {}
              : { azimuth: pattern.distribution.azimuth.map(encode) }),
            shares: pattern.distribution.shares.map(
              (row: readonly number[]): JsonNumber[] => row.map(encode),
            ),
          },
        }),
    ...(pattern.picture === undefined
      ? {}
      : {
          picture: {
            halfAngle: encode(pattern.picture.halfAngle),
            columns: pattern.picture.columns,
            colors: pattern.picture.colors.map(
              ({ r, g, b, a, hex }: IAutoMovieColor): Record<string, unknown> => ({
                r: encode(r),
                g: encode(g),
                b: encode(b),
                a,
                hex,
              }),
            ),
          },
        }),
  };
  const encodedReach: JsonNumber = encode(reach);
  const encodedBaseDecay: JsonNumber = encode(baseDecay);
  light.userData[LIGHT_PATTERN_SPEC_KEY] = {
    pattern: encodedPattern,
    reach: encodedReach,
    baseDecay: encodedBaseDecay,
    ...(hasNegZero ? { hasNegZero: true } : {}),
  };
}

type JsonNumber = number | "-0";
