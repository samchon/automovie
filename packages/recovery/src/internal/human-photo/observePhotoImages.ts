import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { AutoMovieRecoveryPhotoSession } from "../../photo/AutoMovieRecoveryPhotoSession";
import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import type { IPhotoReader } from "../../photo/IPhotoReader";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import type { IMarks } from "../../photo/photoMarks";
import type { IPhotoRegion } from "../../photo/runtime";
import type { IPhotoDetection } from "../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoFace } from "../../photo/runtime/structures/IPhotoFace";
import { refusePhotoInput } from "../photo-measure/refusePhotoInput";
import { admitPhotoPortraits } from "./admitPhotoPortraits";

/**
 * Read each photo in order. An unreadable one stays in its place without marks.
 *
 * @returns The observations with their findings, and the places of the unreadable photos.
 */
export async function observePhotoImages(
  request: Omit<IPhotoRequest, "baseline" | "appearance">,
): Promise<{
  readonly observed: IAutoMovieResult<IPhotoObservation[], IAutoMovieRecoveryError.IAdmission>;
  readonly unread: ReadonlySet<number>;
}> {
  const { images, portrait, stature } = request;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (images.length === 0)
    errors.push(refusePhotoInput("$input.images", 0, "at least one view", "Supply a photo."));
  const crops: Map<number, IPhotoRegion | null> = admitPhotoPortraits(
    images,
    portrait,
    errors,
  );
  if (stature !== undefined && stature <= 0)
    errors.push(refusePhotoInput("$input.stature", stature, "a finite positive height", "Supply millimetres or omit stature."));
  const views: IPhotoObservation[] = [];
  const unread: Set<number> = new Set();
  if (images.length > 0) {
    const signal: AbortSignal = request.signal ?? new AbortController().signal;
    let owned: AutoMovieRecoveryPhotoSession | undefined;
    let reader: IPhotoReader;
    if (request.reader) reader = request.reader;
    else {
      owned = new AutoMovieRecoveryPhotoSession(request.models);
      reader = owned;
    }
    try {
      for (const [index, { type, image }] of images.entries()) {
        signal.throwIfAborted();
        const found: IPhotoDetectorResult<IPhotoDetection> =
          await reader.read(image, crops.get(index) ?? null, signal);
        signal.throwIfAborted();
        if (!found.success) {
          errors.push(
            refusePhotoInput(
              `$input.images[${index}].image`,
              found.reason,
              "a readable photo",
              found.message,
            ),
          );
          unread.add(index);
          views.push({ type, face: null, marks: { levels: {}, spans: {} } });
          continue;
        }
        const face: IPhotoFace | null = crops.get(index)
          ? structuredClone(found.value.face)
          : null;
        const marks: IMarks = await request.confirm(found.value, index);
        signal.throwIfAborted();
        views.push({ type, face, marks: structuredClone(marks) });
      }
    } finally {
      owned?.close();
    }
  }
  return {
    observed: errors.length === 0
      ? { success: true, value: views }
      : { success: false, value: views, errors },
    unread,
  };
}
