import type { Face } from "@tensorflow-models/face-landmarks-detection";
import type { Pose } from "@tensorflow-models/pose-detection";

import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import type { IPhotoPerson } from "../../../photo/runtime/structures/IPhotoPerson";
import type { IPhotoPose } from "../../../photo/runtime/structures/IPhotoPose";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";
import type { IPhotoSize } from "../photo-image/IPhotoSize";
import { drawPhotoRegion } from "../photo-image/drawPhotoRegion";
import { fitPhotoWorkingSize } from "../photo-image/fitPhotoWorkingSize";
import { readPhotoFace } from "../photo-pose/readPhotoFace";
import { readPhotoMask } from "../photo-pose/readPhotoMask";
import { readPhotoPose } from "../photo-pose/readPhotoPose";
import type { IPhotoDetectorDetectRequest } from "./IPhotoDetectorDetectRequest";
import type { IPhotoDetectors } from "./IPhotoDetectors";

/**
 * Read the person, foreground and optional face on one photo.
 *
 * The photo is decoded once with its EXIF orientation applied, and every
 * coordinate refers to that oriented image. The whole photo is shrunk to the
 * pixel budget for BlazePose; the face region is read separately from the
 * decoded photo, at native resolution when the budget allows. Both detectors
 * are reset first and given no timestamp, so no region or filter state from
 * an earlier photo steers this one. The decoded photo is released before
 * answering.
 *
 * @param detectors The loaded detectors.
 * @param request The photo and its limits.
 * @returns The detection, or why it was refused or failed.
 */
export async function detectPhoto(
  detectors: IPhotoDetectors,
  request: IPhotoDetectorDetectRequest,
): Promise<IPhotoDetectorResult<IPhotoDetection>> {
  const image: Blob = request.image;
  const budget: IPhotoDetectorBudget = request.budget;
  const region: IPhotoRegion | null = request.face;
  if (image.size > budget.bytes)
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
    const width: number = bitmap.width;
    const height: number = bitmap.height;
    if (
      region !== null &&
      (region.width === 0 ||
        region.height === 0 ||
        region.left + region.width > width ||
        region.top + region.height > height)
    )
      return {
        success: false,
        reason: "region",
        message: "The face region does not lie inside the photo",
      };

    const working: IPhotoSize = fitPhotoWorkingSize(
      width,
      height,
      budget.pixels,
    );
    const whole: IPhotoRegion = { left: 0, top: 0, width, height };
    detectors.pose.reset();
    const poses: Pose[] = await detectors.pose.estimatePoses(
      drawPhotoRegion(bitmap, whole, working),
      { maxPoses: 1, flipHorizontal: false },
    );
    const found: Pose | undefined = poses[0];
    let person: IPhotoPerson | null = null;
    if (found !== undefined) {
      if (found.score === undefined || found.segmentation === undefined)
        throw new Error("BlazePose returned a pose without score or segmentation");
      // Read the mask first: it owns a tensor to dispose even if a site fails.
      const silhouette: IPhotoSilhouette = await readPhotoMask(
        found.segmentation,
        width,
        height,
      );
      const pose: IPhotoPose = readPhotoPose(
        found.score,
        found.keypoints,
        width / working.width,
        height / working.height,
      );
      person = { pose, silhouette };
    }

    let face: IPhotoFace | null = null;
    if (region !== null) {
      const crop: IPhotoSize = fitPhotoWorkingSize(
        region.width,
        region.height,
        budget.pixels,
      );
      detectors.face.reset();
      const faces: Face[] = await detectors.face.estimateFaces(
        drawPhotoRegion(bitmap, region, crop),
        { flipHorizontal: false, staticImageMode: true },
      );
      if (faces[0] !== undefined)
        face = readPhotoFace(
          faces[0].keypoints,
          region,
          region.width / crop.width,
          region.height / crop.height,
        );
    }
    return {
      success: true,
      value: { width, height, backend: detectors.backend, person, face },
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
