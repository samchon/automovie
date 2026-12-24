import {
  SupportedModels,
  createDetector,
  type Face,
  type FaceLandmarksDetector,
  type Keypoint,
} from "@tensorflow-models/face-landmarks-detection";
import type { io } from "@tensorflow/tfjs-core";

import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEnginePoint } from "../../../photo/runtime/structures/IPhotoEnginePoint";
import type { ITensorDetector } from "./ITensorDetector";
import { createTensorEngine } from "./createTensorEngine";
import { readPhotoEngineOptions } from "./readPhotoEngineOptions";

/**
 * Face Mesh with its face detector.
 *
 * Options: `maxFaces`, the most faces to report in one image, and
 * `refineLandmarks` for the graph with refined eyes and lips, whose 478
 * vertices begin with the same 468. Face Mesh reports neither a score nor a
 * confidence, and its z has no metric meaning and is dropped. The package
 * names whole contours, not vertices, so a vertex is known by its index.
 */
export const FACE_MESH_ENGINE: IPhotoEngine = createTensorEngine(
  ["detector", "landmark"],
  async (
    graphs: Readonly<Record<"detector" | "landmark", io.IOHandler>>,
    options: Readonly<Record<string, unknown>>,
  ): Promise<ITensorDetector> => {
    const detector: FaceLandmarksDetector = await createDetector(
      SupportedModels.MediaPipeFaceMesh,
      {
        runtime: "tfjs",
        ...readPhotoEngineOptions(options, { maxFaces: 1, refineLandmarks: false }),
        detectorModelUrl: graphs.detector,
        landmarkModelUrl: graphs.landmark,
      },
    );
    return {
      async detect(image: ImageData): Promise<IPhotoEngineInstance[]> {
        detector.reset();
        const faces: Face[] = await detector.estimateFaces(image, {
          flipHorizontal: false,
          staticImageMode: true,
        });
        return faces.map(
          (face: Face): IPhotoEngineInstance => ({
            score: null,
            points: face.keypoints.map(
              ({ x, y }: Keypoint): IPhotoEnginePoint => ({ x, y, confidence: null }),
            ),
            mask: null,
          }),
        );
      },
      dispose: (): void => detector.dispose(),
    };
  },
);
