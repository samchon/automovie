import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";
import { getBackend, setBackend } from "@tensorflow/tfjs-core";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";
import type { IPhotoDetectors } from "../photo-detector/IPhotoDetectors";
import { detectPhoto } from "../photo-detector/detectPhoto";
import { loadPhotoDetectors } from "../photo-detector/loadPhotoDetectors";

/** Load the browser's TensorFlow.js detectors for one subject. */
export async function loadPhotoModels(
  models: string,
  backend: PhotoDetectorBackend,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  const loaded: IPhotoDetectorResult<IPhotoDetectors> = await loadPhotoDetectors(
    { models, backend },
    location.href,
    signal,
  );
  if (!loaded.success) return loaded;
  const detectors: IPhotoDetectors = loaded.value;
  return {
    success: true,
    value: {
      async detect(image, budget, face) {
        if (getBackend() !== backend && !await setBackend(backend))
          return { success: false, reason: "backend", message: "The detector backend is unavailable" };
        return detectPhoto(detectors, { image, budget, face });
      },
      close(): void {
        try {
          detectors.pose.dispose();
        } finally {
          detectors.face.dispose();
        }
      },
    },
  };
}
