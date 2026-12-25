import type { IAutoMovieLightPattern } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightPatternStore } from "./ILightPatternStore";

/**
 * Give a light of three.js the pattern it is declared with on `store`, or take
 * it back.
 *
 * A pattern holds a slot of `store` until the light loses it, is disposed, or
 * `store.dispose()` is called. Its map is written again only when the pattern
 * or the reach has changed. A light that finds no slot shines alike in every
 * direction, with a fault on it.
 *
 * @param store Explicitly owned light-pattern store for this scene or session.
 * @param reach Half-angle that the light reaches, radians.
 */
export function bindLightPattern(
  store: ILightPatternStore,
  light: THREE.PointLight | THREE.SpotLight,
  pattern: IAutoMovieLightPattern,
  reach: number,
): void {
  store.bind(light, pattern, reach);
}
