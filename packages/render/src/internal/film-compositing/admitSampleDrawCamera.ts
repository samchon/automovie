import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";

/** The code of the fault of a panorama that asks for samples. */
const PANORAMA: string = "panorama-one-sample";

/**
 * Admit a camera for multi-sample shutter/lens accumulation.
 *
 * Clears any prior `panorama-one-sample` fault on `camera`. When `sampled` is
 * true and `camera` is a `PanoramaCamera`, records the `panorama-one-sample`
 * warning fault and returns `false` so the caller draws one sample instead.
 */
export function admitSampleDrawCamera(
  camera: THREE.Camera,
  sampled: boolean = true,
): boolean {
  clearDrawFaults(camera, PANORAMA);
  if (!sampled) return false;
  if (camera instanceof PanoramaCamera) {
    setDrawFault(camera, {
      code: PANORAMA,
      message:
        "The panorama is drawn at one instant and in focus everywhere, because its six views are not sampled over a shutter or a lens.",
      category: "warning",
    });
    return false;
  }
  return true;
}
