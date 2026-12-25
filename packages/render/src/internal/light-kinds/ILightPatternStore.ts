import type { IAutoMovieLightPattern } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Explicitly owned slot table and half-float texture array holding the patterns
 * of up to `LIGHT_PATTERN_SLOTS` active point or spot lights for one scene or
 * session. Call `dispose()` to release every bound light's slot and free the
 * GPU texture array and its backing texel buffer.
 */
export interface ILightPatternStore {
  /** Texture array holding one 256x256 RGBA16F layer per active slot. */
  readonly texture: THREE.DataArrayTexture;

  /** Live world matrices for each slot, shared by identity with bound lights. */
  readonly places: readonly THREE.Matrix4[];

  /** Currently bound light in each slot, or `null` when the slot is free. */
  readonly holders: readonly (THREE.Light | null)[];

  /** Number of currently occupied pattern slots. */
  readonly activeCount: number;

  /**
   * Bind, update, or clear a light's pattern on this store.
   *
   * @param reach Half-angle that the light reaches, radians.
   */
  bind(
    light: THREE.PointLight | THREE.SpotLight,
    pattern: IAutoMovieLightPattern,
    reach: number,
  ): void;

  /** Release every bound light and dispose the GPU texture array. */
  dispose(): void;
}
