import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { resolveSceneCrop } from "./resolveSceneCrop";

/**
 * Read the normalized delivery window currently installed on a perspective or
 * parallel camera. Any other camera, disabled and whole-gate views return `undefined`; other view offsets
 * are normalized and resolved with the Engine's crop contract.
 */
export function readSceneDeliveryCrop(
  camera: THREE.Camera & Partial<Pick<THREE.PerspectiveCamera, "view">>,
): IAutoMovieDeliveryCrop | undefined {
  const { view }: typeof camera = camera;
  if (view === undefined || view === null || view.enabled === false)
    return undefined;
  const { crop, whole, past }: ReturnType<typeof resolveSceneCrop> = resolveSceneCrop(
    {
      left: view.offsetX / view.fullWidth,
      top: view.offsetY / view.fullHeight,
      right: (view.offsetX + view.width) / view.fullWidth,
      bottom: (view.offsetY + view.height) / view.fullHeight,
    },
  );
  // The camera draws what lies outside, so a cut window would tell another picture.
  if (past !== null)
    throw new RangeError("The view offset of the camera reaches past its gate.");
  return whole ? undefined : crop;
}
