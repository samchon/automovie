import type {
  IAutoMovieFog,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieEnvironmentTextureOwnership } from "./internal/AutoMovieEnvironmentTextureOwnership";
import { readEnvironmentColorSpace } from "./internal/readEnvironmentColorSpace";

/** Public operations for Auto Movie Render Scene Environment. */
export namespace AutoMovieRenderSceneEnvironment {
  /**
   * Apply image lighting and background without adding scene-graph children.
   *
   * A declared image reaches the scene only when the host resolved it; an image
   * the host could not decode leaves image lighting unset and uses the declared
   * solid background, or transparency when that background is null. The
   * resolved texture is configured here (equirectangular mapping and the
   * color-space convention selected from its storage type), so the caller hands
   * over a texture object this scene owns, never one a material is also writing
   * sampling state onto. The exclusive handoff retires earlier cube/PMREM
   * conversions once. Stable inputs keep their cache and version; legal
   * content, sampling or generation changes retire the old conversion before a
   * replacement tuple is accepted. Immutable capacity changes require a new
   * Texture and decoded Source. Shared ownership and failed retirement refuse
   * before scene state changes.
   */
  export function applySceneEnvironment(
    scene: THREE.Scene,
    environment: IAutoMovieSceneEnvironment | null | undefined,
    texture?: THREE.Texture,
  ): void {
    if (environment === null || environment === undefined) {
      scene.environment = null;
      scene.background = null;
      return;
    }
    if (environment.image !== null && texture !== undefined) {
      AutoMovieEnvironmentTextureOwnership.configure(
        texture,
        environmentColorSpace(texture),
      );
      scene.environment = texture;
      scene.background = texture;
    } else {
      scene.environment = null;
      scene.background =
        environment.background === null
          ? null
          : new THREE.Color(
              environment.background.r,
              environment.background.g,
              environment.background.b,
            );
    }
    scene.environmentIntensity = environment.intensity;
    scene.environmentRotation.set(
      0,
      (environment.rotationDeg * Math.PI) / 180,
      0,
    );
    scene.backgroundRotation.copy(scene.environmentRotation);
  }

  /**
   * Put the scene's declared atmosphere on a `three.js` scene, or clear it when
   * nothing is declared.
   *
   * `FogExp2` is the exact law {@link IAutoMovieFog} documents and
   * {@link sceneFogTransmittance} reproduces on the CPU: the shader's `1 -
   * exp(-(density * depth)^2)` mix toward `color`. Nothing is converted on the
   * way in. `density` is handed over verbatim, and the color is written with
   * `setRGB` on the working (linear) color space, the same call
   * {@link applyLightState} makes for a light, because `IAutoMovieColor` is
   * linear by contract and a second convention here would make the fog and the
   * key light disagree about what `0.5` means.
   *
   * Exported, and separate from {@link buildScene}, for the reason `buildLight`
   * is: a host that assembles its own scene graph (a production's film page,
   * which is what the offline renderer captures) must apply the FILM's
   * atmosphere through this one call rather than decorating its page with fog
   * of its own. A page that fogs itself proves nothing about the production.
   *
   * Absent or `null` clears `scene.fog`, which is `three.js`'s own "no fog":
   * fog-capable materials stop receiving the fog term. That omission says
   * nothing about other render state or byte-for-byte frame equality.
   */
  export function applySceneFog(
    scene: THREE.Scene,
    fog: IAutoMovieFog | null | undefined,
  ): void {
    /*
     * Put the scene's declared atmosphere on a `three.js` scene, or clear it when
     * nothing is declared.
     *
     * `FogExp2` is the exact law IAutoMovieFog documents and
     * sceneFogTransmittance reproduces on the CPU: the shader's `1 -
     * exp(-(density * depth)^2)` mix toward `color`. Nothing is converted on the
     * way in. `density` is handed over verbatim, and the color is written with
     * `setRGB` on the working (linear) color space, the same call
     * applyLightState makes for a light, because `IAutoMovieColor` is linear
     * by contract and a second convention here would make the fog and the key light
     * disagree about what `0.5` means.
     *
     * Exported, and separate from buildScene, for the reason `buildLight`
     * is: a host that assembles its own scene graph (a production's film page,
     * which is what the offline renderer captures) must apply the FILM's atmosphere
     * through this one call rather than decorating its page with fog of its own. A
     * page that fogs itself proves nothing about the production.
     *
     * Absent or `null` clears `scene.fog`, which is `three.js`'s own "no fog":
     * fog-capable materials stop receiving the fog term. That omission says nothing
     * about other render state or byte-for-byte frame equality.
     */
    if (fog === null || fog === undefined) {
      scene.fog = null;
      return;
    }
    const built: THREE.FogExp2 = new THREE.FogExp2(0x000000, fog.density);
    built.color.setRGB(fog.color.r, fog.color.g, fog.color.b);
    scene.fog = built;
  }
}

/*
 * Choose the environment color-space convention from decoded texture storage.
 *
 * Unsigned-byte textures are treated as sRGB; all other component types are
 * treated as linear. The decoder must supply data consistent with that
 * convention. Storage type alone does not establish an image's color profile,
 * transfer function or physical radiance, and this helper inspects none of
 * those properties. Material bindings have their own color-space role.
 */
function environmentColorSpace(texture: THREE.Texture): THREE.ColorSpace {
  return readEnvironmentColorSpace(texture) === "srgb"
    ? THREE.SRGBColorSpace
    : THREE.LinearSRGBColorSpace;
}
