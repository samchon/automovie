import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import type { IPhotoDetectors } from "../photo-detector/IPhotoDetectors";
import { closePhotoDetectors } from "../photo-detector/closePhotoDetectors";
import { openPhotoDetectors } from "../photo-detector/openPhotoDetectors";
import { yieldPhotoTask } from "../photo-detector/yieldPhotoTask";
import type { IPhotoSegmentRequest } from "./IPhotoSegmentRequest";
import { readPhotoSegmentation } from "./readPhotoSegmentation";

/**
 * Segment one photo with one model.
 *
 * The model opens the way a detector does: its files are fetched from the
 * page's origin and verified before the engine sees them.
 *
 * @param request The photo and the model.
 * @param packaged The installed engines, by name.
 * @param base The page URL.
 * @param signal Cancels downloads and remaining inference stages.
 */
export async function segmentPhoto(
  request: IPhotoSegmentRequest,
  packaged: Readonly<Record<string, IPhotoEngine>>,
  base: string,
  signal: AbortSignal = new AbortController().signal,
): Promise<IPhotoDetectorResult<IPhotoSegmentation>> {
  const { id, engine, graphs, options, classes } = request.spec;
  const opened: IPhotoDetectorResult<IPhotoDetectors> = await openPhotoDetectors(
    {
      models: request.models,
      backend: request.backend,
      set: { detectors: [{ id, engine, graphs, options, reads: "photo" }] },
    },
    packaged,
    base,
    signal,
  );
  if (!opened.success) return opened;
  try {
    await yieldPhotoTask(signal);
    const found: IPhotoDetectorResult<IPhotoEngineInstance[]> =
      await opened.value.open[0]!.session.detect(request.image);
    await yieldPhotoTask(signal);
    if (!found.success) return found;
    const value: IPhotoSegmentation = readPhotoSegmentation(request.image, classes, found.value);
    await yieldPhotoTask(signal);
    return { success: true, value };
  } catch (error: unknown) {
    return {
      success: false,
      reason: "detector",
      message: error instanceof Error ? error.message : "The segmenter failed",
    };
  } finally {
    closePhotoDetectors(opened.value);
  }
}
