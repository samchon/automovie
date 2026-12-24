import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { resolveSceneCrop } from "./resolveSceneCrop";

/**
 * Read the normalized delivery window currently installed on a perspective
 * camera. Disabled and whole-gate views return `undefined`; other view offsets
 * are normalized and resolved with the Engine's crop contract.
 */
export function readSceneDeliveryCrop(
  camera: THREE.PerspectiveCamera,
): IAutoMovieDeliveryCrop | undefined {
  const view: THREE.PerspectiveCamera["view"] = camera.view;
  if (view === null || view.enabled === false) return undefined;
  const { crop, whole }: ReturnType<typeof resolveSceneCrop> = resolveSceneCrop(
    {
      left: view.offsetX / view.fullWidth,
      top: view.offsetY / view.fullHeight,
      right: (view.offsetX + view.width) / view.fullWidth,
      bottom: (view.offsetY + view.height) / view.fullHeight,
    },
  );
  return whole ? undefined : crop;
}
