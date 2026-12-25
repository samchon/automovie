import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import { readLightKind } from "../light-kinds/readLightKind";
import { SHADOW_MAP_REQUESTS } from "./SHADOW_MAP_REQUESTS";
import { setShadowSource } from "./setShadowSource";

/** Write a staged light's shadow casting and shadow map settings. */
export function applyLightShadow(
  built: THREE.Light,
  light: IAutoMovieLight,
): void {
  const kind: ILightKind | null = readLightKind(built);
  const cast: boolean = light.castShadow ?? false;
  const caster: ILightKind.Caster | null = kind?.caster(built, cast) ?? null;
  (caster ?? built).castShadow = cast;
  if (kind === null || caster === null) return;
  // The frame may give the light another shadow, so it comes first.
  const changed: boolean = kind.frameShadow(built, light.shadow);
  const { shadow }: ILightKind.Caster = caster;
  setShadowSource(
    shadow,
    kind.sourceWidth(light.shadow?.sourceSize ?? 0, built),
  );
  if (light.shadow === undefined) {
    if (changed) shadow.camera.updateProjectionMatrix();
    return;
  }
  const requested: number = light.shadow.mapSize;
  if (SHADOW_MAP_REQUESTS.get(shadow) !== requested) {
    SHADOW_MAP_REQUESTS.set(shadow, requested);
    if (
      shadow.mapSize.width !== requested ||
      shadow.mapSize.height !== requested
    ) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapSize.setScalar(requested);
    }
  }
  shadow.bias = light.shadow.bias;
  shadow.normalBias = light.shadow.normalBias;
  if (
    changed ||
    shadow.camera.near !== light.shadow.near ||
    shadow.camera.far !== light.shadow.far
  ) {
    shadow.camera.near = light.shadow.near;
    shadow.camera.far = light.shadow.far;
    shadow.camera.updateProjectionMatrix();
  }
}
