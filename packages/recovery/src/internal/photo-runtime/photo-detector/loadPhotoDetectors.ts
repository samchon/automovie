import * as faceLandmarksDetection from "@tensorflow-models/face-landmarks-detection";
import * as poseDetection from "@tensorflow-models/pose-detection";
import { io, ready, setBackend } from "@tensorflow/tfjs-core";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoModelGraph } from "../photo-model/IPhotoModelGraph";
import { loadPhotoModelGraph } from "../photo-model/loadPhotoModelGraph";
import { PHOTO_MODEL_GRAPHS } from "../photo-model/PHOTO_MODEL_GRAPHS";
import type { IPhotoDetectorLoadRequest } from "./IPhotoDetectorLoadRequest";
import type { IPhotoDetectors } from "./IPhotoDetectors";

/**
 * Start the requested backend and build both detectors from verified graphs.
 *
 * The packages' own `createDetector` builds the TF.js runtime of BlazePose
 * Full and Face Mesh from loaders holding the pinned graphs in memory, so no
 * default TF Hub address is ever fetched. BlazePose runs without temporal
 * smoothing of landmarks or mask, since photos are independent. A backend
 * that fails to start is reported, never replaced by another.
 *
 * @param request The load request.
 * @param base The worker's own URL.
 * @returns The detectors, or why they could not load.
 */
export async function loadPhotoDetectors(
  request: IPhotoDetectorLoadRequest,
  base: string,
): Promise<IPhotoDetectorResult<IPhotoDetectors>> {
  if (!(await setBackend(request.backend)))
    return {
      success: false,
      reason: "backend",
      message: `The ${request.backend} backend could not start in the worker`,
    };
  await ready();

  let loaders: io.IOHandler[];
  try {
    loaders = await Promise.all(
      [
        PHOTO_MODEL_GRAPHS.poseDetector,
        PHOTO_MODEL_GRAPHS.poseLandmark,
        PHOTO_MODEL_GRAPHS.faceDetector,
        PHOTO_MODEL_GRAPHS.faceLandmark,
      ].map(
        (graph: IPhotoModelGraph): Promise<io.IOHandler> =>
          loadPhotoModelGraph(graph, request.models, base),
      ),
    );
  } catch (error: unknown) {
    return {
      success: false,
      reason: "model",
      message: error instanceof Error ? error.message : "A model file failed to load",
    };
  }

  try {
    const pose: poseDetection.PoseDetector = await poseDetection.createDetector(
      poseDetection.SupportedModels.BlazePose,
      {
        runtime: "tfjs",
        modelType: "full",
        enableSmoothing: false,
        enableSegmentation: true,
        smoothSegmentation: false,
        detectorModelUrl: loaders[0],
        landmarkModelUrl: loaders[1],
      },
    );
    const face: faceLandmarksDetection.FaceLandmarksDetector =
      await faceLandmarksDetection.createDetector(
        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
        {
          runtime: "tfjs",
          refineLandmarks: false,
          maxFaces: 1,
          detectorModelUrl: loaders[2],
          landmarkModelUrl: loaders[3],
        },
      );
    return {
      success: true,
      value: { pose, face, backend: request.backend },
    };
  } catch {
    return {
      success: false,
      reason: "detector",
      message: "The detectors could not be built from their graphs",
    };
  }
}
