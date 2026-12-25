import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import type { IDrawFault } from "../draw-faults/IDrawFault";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { configureEnvironmentTexture } from "./configureEnvironmentTexture";
import { decodeSrgbTexels } from "./decodeSrgbTexels";
import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

/**
 * Light and back a scene by its environment. A resolved image drives both with
 * one shared rotation; an environment without an image has its background only.
 *
 * An image that was not loaded, or not read, lights nothing: the background
 * colour is drawn, and the scene names the image as a fault. So it does with an
 * image whose own colour profile is not applied, unless the scene states how the
 * image is read.
 */
export function applySceneEnvironment(
  scene: THREE.Scene,
  environment: IAutoMovieSceneEnvironment | null | undefined,
  texture?: THREE.Texture,
): void {
  clearDrawFaults(scene, MISSING);
  clearDrawFaults(scene, PROFILE);
  if (environment === null || environment === undefined) {
    scene.environment = null;
    scene.background = null;
    return;
  }
  const unread: IDrawFault | undefined = texture &&
    readDrawFaults(texture).find((
    { code },
  ): boolean => code === "texture-missing");
  if (
    environment.image !== null &&
    (texture === undefined ||
    unread !== undefined)
  )
    setDrawFault(scene, {
      code: MISSING,
      message: `The scene is drawn without the light and the picture of its environment image "${environment.image}", which was not loaded. ${unread?.message ?? ""}`.trimEnd(),
    });
  if (
    environment.image !== null &&
    texture !== undefined &&
    unread === undefined
  ) {
    if ((environment.imageColorSpace ?? null) === null)
      for (const fault of readDrawFaults(texture))
        if (fault.code === PROFILE) setDrawFault(scene, fault);
    const srgb: boolean =
      readEnvironmentColorSpace(texture, environment.imageColorSpace) ===
      "srgb";
    const encoded: boolean = srgb && texture.type !== THREE.UnsignedByteType;
    // The device decodes bytes; deeper samples are decoded here.
    if (encoded) decodeSrgbTexels(texture);
    configureEnvironmentTexture(
      texture,
      srgb && !encoded ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace,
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
  const yaw: number = (environment.rotationDeg * Math.PI) / 180;
  const { rotation }: IAutoMovieSceneEnvironment = environment;
  if (rotation === null || rotation === undefined)
    scene.environmentRotation.set(0, yaw, 0);
  else
    scene.environmentRotation.setFromQuaternion(
      new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w).multiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      ),
    );
  scene.backgroundRotation.copy(scene.environmentRotation);
}

const MISSING: string = "environment-missing";
const PROFILE: string = "texture-profile";
