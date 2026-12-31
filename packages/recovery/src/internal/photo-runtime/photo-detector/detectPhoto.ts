import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { IPhotoSize } from "../photo-image/IPhotoSize";
import { drawPhotoRegion } from "../photo-image/drawPhotoRegion";
import { fitPhotoWorkingSize } from "../photo-image/fitPhotoWorkingSize";
import { runPhotoDetector } from "../photo-instance/runPhotoDetector";
import { selectPhotoFace } from "../photo-instance/selectPhotoFace";
import { selectPhotoPerson } from "../photo-instance/selectPhotoPerson";
import type { IPhotoDetectorDetectRequest } from "./IPhotoDetectorDetectRequest";
import type { IPhotoDetectors } from "./IPhotoDetectors";
import { yieldPhotoTask } from "./yieldPhotoTask";

/**
 * Run every open detector on one photo.
 *
 * The photo is decoded once with its EXIF orientation applied, and every
 * coordinate refers to that oriented image. Each detector reads the whole
 * photo or each requested region, cut from the decoded photo and shrunk only
 * when it exceeds the pixels the host or the model set allows. The decoded
 * photo is released before answering.
 *
 * @param detectors The open detectors.
 * @param request The photo and its limits.
 * @param signal Cancels further inference for this subject.
 * @returns The detection, or why it was refused or failed.
 */
export async function detectPhoto(
  detectors: IPhotoDetectors,
  request: IPhotoDetectorDetectRequest,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetection>> {
  const image: Blob = request.image;
  const budget: IPhotoDetectorBudget = request.budget;
  if (budget.bytes !== undefined && image.size > budget.bytes)
    return {
      success: false,
      reason: "budget",
      message: `The photo has ${image.size} bytes, over the budget of ${budget.bytes}`,
    };

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(image, { imageOrientation: "from-image" });
  } catch {
    return {
      success: false,
      reason: "decode",
      message: "The photo could not be decoded",
    };
  }
  try {
    signal.throwIfAborted();
    const { width, height }: ImageBitmap = bitmap;
    for (const region of request.regions)
      if (
        region.width === 0 ||
        region.height === 0 ||
        region.left + region.width > width ||
        region.top + region.height > height
      )
        return {
          success: false,
          reason: "region",
          message: "A region does not lie inside the photo",
        };

    const whole: IPhotoRegion = { left: 0, top: 0, width, height };
    const instances: IPhotoInstance[] = [];
    for (const { spec, session } of detectors.open)
      for (const region of spec.reads === "photo" ? [whole] : request.regions) {
        await yieldPhotoTask(signal);
        const size: IPhotoSize = fitPhotoWorkingSize(
          region.width,
          region.height,
          budget.pixels ?? spec.pixels ?? Infinity,
        );
        const found: IPhotoDetectorResult<IPhotoInstance[]> =
          await runPhotoDetector(
            spec,
            session,
            region,
            drawPhotoRegion(bitmap, region, size),
          );
        if (!found.success) return found;
        instances.push(...found.value);
      }
    await yieldPhotoTask(signal);
    return {
      success: true,
      value: {
        width,
        height,
        backend: detectors.backend,
        instances,
        person: selectPhotoPerson(instances),
        face: selectPhotoFace(instances),
      },
    };
  } catch {
    return {
      success: false,
      reason: "detector",
      message: "The detectors failed on the photo",
    };
  } finally {
    bitmap.close();
  }
}
