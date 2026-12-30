import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";
import { runPhotoTask } from "../photo-detector/runPhotoTask";
import type { IPhotoRuntime } from "../photo-model/IPhotoRuntime";
import { loadPhotoRuntime } from "../photo-model/loadPhotoRuntime";
import type { IPhotoSegmentRequest } from "./IPhotoSegmentRequest";
import { segmentPhoto } from "./segmentPhoto";

/** Hold an independent image while waiting for the page's inference backend. */
export async function runPhotoSegment(
  image: ImageData,
  models: string,
  spec: IPhotoSegmenterSpec,
  backend: PhotoDetectorBackend,
  signal: AbortSignal = new AbortController().signal,
): Promise<IPhotoSegmentation> {
  signal.throwIfAborted();
  const request: IPhotoSegmentRequest = structuredClone({ image, models, spec, backend });
  return runPhotoTask(async (): Promise<IPhotoSegmentation> => {
    const runtime: IPhotoRuntime = await loadPhotoRuntime(models, signal);
    request.models = runtime.models;
    const result: IPhotoDetectorResult<IPhotoSegmentation> = await segmentPhoto(
      request, runtime.engines, location.href, signal,
    );
    if (!result.success) throw new Error(`Photo segmentation failed: ${result.message}`);
    return result.value;
  }, signal);
}
