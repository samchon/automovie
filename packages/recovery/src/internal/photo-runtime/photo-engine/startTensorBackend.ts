import {
  findBackendFactory,
  getBackend,
  ready,
  setBackend,
} from "@tensorflow/tfjs-core";

import type { IPhotoDetectorFailure } from "../../../photo/runtime/structures/IPhotoDetectorFailure";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/**
 * Make TensorFlow.js run on a backend.
 *
 * A backend that this worker does not hold or that fails to start is
 * reported and never replaced by another.
 *
 * @param backend The backend's name in the TensorFlow.js registry.
 * @returns Null once it runs, or the failure.
 */
export async function startTensorBackend(
  backend: PhotoDetectorBackend,
): Promise<IPhotoDetectorFailure | null> {
  if (
    getBackend() !== backend &&
    (findBackendFactory(backend) === null || !(await setBackend(backend)))
  )
    return {
      success: false,
      reason: "backend",
      message: `The ${backend} backend could not start`,
    };
  await ready();
  return null;
}
