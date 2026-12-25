import {
  SupportedModels,
  createDetector,
  type Keypoint,
  type Pose,
  type PoseDetector,
} from "@tensorflow-models/pose-detection";
import type { io } from "@tensorflow/tfjs-core";

import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEngineMask } from "../../../photo/runtime/structures/IPhotoEngineMask";
import type { IPhotoEnginePoint } from "../../../photo/runtime/structures/IPhotoEnginePoint";
import type { ITensorDetector } from "./ITensorDetector";
import { createTensorEngine } from "./createTensorEngine";
import { readPhotoEngineOptions } from "./readPhotoEngineOptions";
import { readTensorMask } from "./readTensorMask";

/**
 * BlazePose with its foreground, for the lite, full or heavy landmark graph.
 *
 * It runs without temporal smoothing and is reset before each image, since
 * photos are independent. It keeps the first detection after suppression, so
 * an image of several people yields one of them: give each person a region of
 * their own to read them all.
 */
export const BLAZEPOSE_ENGINE: IPhotoEngine = createTensorEngine(
  ["detector", "landmark"],
  async (
    graphs: Readonly<Record<"detector" | "landmark", io.IOHandler>>,
    options: Readonly<Record<string, unknown>>,
  ): Promise<ITensorDetector> => {
    readPhotoEngineOptions(options, {});
    const detector: PoseDetector = await createDetector(
      SupportedModels.BlazePose,
      {
        runtime: "tfjs",
        enableSmoothing: false,
        enableSegmentation: true,
        smoothSegmentation: false,
        detectorModelUrl: graphs.detector,
        landmarkModelUrl: graphs.landmark,
      },
    );
    return {
      async detect(image: ImageData): Promise<IPhotoEngineInstance[]> {
        detector.reset();
        const poses: Pose[] = await detector.estimatePoses(image, {
          flipHorizontal: false,
        });
        const instances: IPhotoEngineInstance[] = [];
        for (const pose of poses) {
          const mask: IPhotoEngineMask | null =
            pose.segmentation === undefined
              ? null
              : await readTensorMask(pose.segmentation.mask);
          instances.push({
            score: pose.score ?? null,
            points: pose.keypoints.map(
              (point: Keypoint): IPhotoEnginePoint => ({
                name: point.name,
                x: point.x,
                y: point.y,
                confidence: point.score ?? null,
              }),
            ),
            mask,
          });
        }
        return instances;
      },
      dispose: (): void => detector.dispose(),
    };
  },
);
