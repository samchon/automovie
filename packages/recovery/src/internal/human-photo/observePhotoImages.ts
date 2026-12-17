import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieRecoveryPhotoSession } from "../../photo/AutoMovieRecoveryPhotoSession";
import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import type { IPhotoReader } from "../../photo/IPhotoReader";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import type { IMarks } from "../../photo/photoMarks";
import type { IPhotoRegion } from "../../photo/runtime";
import type { IPhotoDetection } from "../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoFace } from "../../photo/runtime/structures/IPhotoFace";
import { admitPhotoPortraits } from "./admitPhotoPortraits";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

export async function observePhotoImages(
  request: Omit<IPhotoRequest, "baseline" | "appearance">,
): Promise<IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission, null>> {
  const { images, portrait, stature } = request;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (images.length === 0)
    errors.push(refuseRecoveryHumanPhoto("$input.images", 0, "at least one view", "Supply a front or side photo."));
  const crops: Map<number, IPhotoRegion> = admitPhotoPortraits(
    images,
    portrait,
    errors,
  );
  if (stature !== undefined && !(stature > 0 && Number.isFinite(stature)))
    errors.push(refuseRecoveryHumanPhoto("$input.stature", stature, "a finite positive height", "Supply millimetres or omit stature."));
  if (errors.length) return { success: false, errors, value: null };

  const signal: AbortSignal = request.signal ?? new AbortController().signal;
  let owned: AutoMovieRecoveryPhotoSession | undefined;
  let reader: IPhotoReader;
  if (request.reader) reader = request.reader;
  else {
    owned = new AutoMovieRecoveryPhotoSession(request.models);
    reader = owned;
  }
  const views: IPhotoObservation[] = [];
  try {
    for (const [index, { type, image }] of images.entries()) {
      signal.throwIfAborted();
      const found: IPhotoDetectorResult<IPhotoDetection> =
        await reader.read(image, crops.get(index) ?? null, signal);
      signal.throwIfAborted();
      if (!found.success)
        return {
          success: false, value: null,
          errors: [refuseRecoveryHumanPhoto(
            `$input.images[${index}].image`, found.reason, "a readable photo", found.message,
          )],
        };
      const face: IPhotoFace | null = crops.has(index)
        ? structuredClone(found.value.face)
        : null;
      const marks: IMarks = await request.confirm(found.value, index);
      signal.throwIfAborted();
      views.push({ type, face, marks: structuredClone(marks) });
    }
  } finally {
    owned?.close();
  }

  return { success: true, value: views };
}
