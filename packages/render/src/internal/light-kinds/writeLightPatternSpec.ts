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
 * runtime ownership remains isolated on a non-enumerable symbol. Freeze
 * only the copied samples so the store can borrow them across draws.
 *
 * @returns The recorded samples for the immediate bind, with signed zeros intact.
 */
export function writeLightPatternSpec(
  light: THREE.PointLight | THREE.SpotLight,
  pattern: IAutoMovieLightPattern,
  reach: number,
): IAutoMovieLightPattern {
  const owner: ILightPatternOwner | undefined = readLightPatternOwner(light);
  const existing: ILightPatternSpec | undefined = readLightPatternSpec(light);
  if (pattern.distribution === undefined && pattern.picture === undefined) {
    if (owner !== undefined) owner.release();
    else if (existing !== undefined) light.decay = existing.baseDecay;
    delete light.userData[LIGHT_PATTERN_SPEC_KEY];
    return pattern;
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
    return existing.pattern;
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
            polar: Object.freeze(Array.from(pattern.distribution.polar, encode)),
            ...(pattern.distribution.azimuth === undefined
              ? {}
              : { azimuth: Object.freeze(Array.from(pattern.distribution.azimuth, encode)) }),
            shares: Object.freeze(Array.from(
              pattern.distribution.shares,
              (row: readonly number[]): readonly JsonNumber[] => Object.freeze(Array.from(row, encode)),
            )),
          },
        }),
    ...(pattern.picture === undefined
      ? {}
      : {
          picture: {
            halfAngle: encode(pattern.picture.halfAngle),
            columns: pattern.picture.columns,
            colors: Object.freeze(Array.from(
              pattern.picture.colors,
              ({ r, g, b, a, hex }: IAutoMovieColor): Record<string, unknown> => Object.freeze({
                r: encode(r),
                g: encode(g),
                b: encode(b),
                a,
                hex,
              }),
            )),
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
  return hasNegZero ? pattern : readLightPatternSpec(light)!.pattern;
}

type JsonNumber = number | "-0";
