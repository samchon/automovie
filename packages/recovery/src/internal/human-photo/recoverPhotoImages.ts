import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieRecoveryPhotoSession } from "../../photo/AutoMovieRecoveryPhotoSession";
import { fitPhotoFace, type IPhotoFaceFit } from "../../photo/fit";
import { photoFaceScale } from "../../photo/fit/photoFaceScale";
import type { IMarks, IPhotoMarks } from "../../photo/photoMarks";
import type { IPhotoReader } from "../../photo/IPhotoReader";
import type { IPhotoRecovery } from "../../photo/IPhotoRecovery";
import type { IPhotoRequest } from "../../photo/IPhotoRequest";
import type { IPhotoDetection } from "../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoFace } from "../../photo/runtime/structures/IPhotoFace";
import { assemblePhotoParameters } from "./assemblePhotoParameters";
import { measurePhotoMarks } from "./measurePhotoMarks";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

export async function recoverPhotoImages(
  request: IPhotoRequest,
): Promise<IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission, null>> {
  const { images, portrait, stature, baseline, appearance } = request;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (images.length === 0)
    errors.push(refuseRecoveryHumanPhoto("$input.images", 0, "at least one view", "Supply a front or side photo."));
  if (portrait && images[portrait.index]?.type !== "front")
    errors.push(refuseRecoveryHumanPhoto("$input.portrait.index", portrait.index, "a front view", "Select a front photo."));
  if (portrait) {
    const { left, top, width, height } = portrait.region;
    if (![left, top, width, height].every((n: number): boolean => Number.isInteger(n) && n >= 0 && n <= 0xffffffff) ||
        width === 0 || height === 0)
      errors.push(refuseRecoveryHumanPhoto(
        "$input.portrait.region", portrait.region, "a positive crop in whole pixels",
        "Supply nonnegative coordinates and positive dimensions within the oriented photo.",
      ));
  }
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
  const views: IPhotoMarks[] = [];
  let face: IPhotoFace | null = null;
  try {
    for (const [index, { type, image }] of images.entries()) {
      signal.throwIfAborted();
      const found: IPhotoDetectorResult<IPhotoDetection> =
        await reader.read(image, portrait?.index === index ? portrait.region : null, signal);
      signal.throwIfAborted();
      if (!found.success)
        return {
          success: false, value: null,
          errors: [refuseRecoveryHumanPhoto(
            `$input.images[${index}].image`, found.reason, "a readable photo", found.message,
          )],
        };
      if (portrait?.index === index) face = structuredClone(found.value.face);
      const marks: IMarks = await request.confirm(found.value, index);
      signal.throwIfAborted();
      views.push({ type, marks: structuredClone(marks) });
    }
  } finally {
    owned?.close();
  }

  const result: IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission, null> =
    measurePhotoMarks(views, stature);
  if (!result.success) return result;
  const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = result.value;
  const fit: IPhotoFaceFit | undefined = face && portrait ? fitPhotoFace(
    baseline.head, face, photoFaceScale(views[portrait.index]!.marks, measurement.anatomy.stature), portrait.model,
  ) : undefined;
  return {
    ...result,
    value: {
      measurement, views, face: fit?.estimates ?? [],
      parameters: assemblePhotoParameters({
        baseline: fit ? { ...baseline, head: fit.head } : baseline, measurement, appearance,
      }),
    },
  };
}
