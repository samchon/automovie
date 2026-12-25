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

/**
 * Record or clear a light's JSON-cloneable pattern declaration and physical
 * base decay in `light.userData`.
 *
 * Keeping pure plain data here (with zero store or light references) preserves
 * declarations across `Object3D.clone()` / `PointLight.copy()` /
 * `SpotLight.copy()` while runtime ownership remains isolated on a
 * non-enumerable symbol.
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
  const plainPattern: IAutoMovieLightPattern = {
    ...(pattern.distribution === undefined
      ? {}
      : {
          distribution: {
            polar: [...pattern.distribution.polar],
            ...(pattern.distribution.azimuth === undefined
              ? {}
              : { azimuth: [...pattern.distribution.azimuth] }),
            shares: pattern.distribution.shares.map(
              (row: readonly number[]): number[] => [...row],
            ),
          },
        }),
    ...(pattern.picture === undefined
      ? {}
      : {
          picture: {
            halfAngle: pattern.picture.halfAngle,
            columns: pattern.picture.columns,
            colors: pattern.picture.colors.map(
              ({ r, g, b, a, hex }: IAutoMovieColor): IAutoMovieColor => ({
                r,
                g,
                b,
                a,
                hex,
              }),
            ),
          },
        }),
  };
  const spec: ILightPatternSpec = {
    pattern: plainPattern,
    reach,
    baseDecay,
  };
  light.userData[LIGHT_PATTERN_SPEC_KEY] = spec;
}
