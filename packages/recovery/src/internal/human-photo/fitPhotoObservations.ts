import type {
  IAutoMovieHumanHeadIdentity,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoFitRequest } from "../../photo/IPhotoFitRequest";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import type { IPhotoObservation } from "../../photo/IPhotoObservation";
import { HUMAN_PHOTO_FACE } from "../../photo/HUMAN_PHOTO_FACE";
import type { IPhotoPart } from "../../photo/IPhotoPart";
import type { IPhotoPartEstimate } from "../../photo/IPhotoPartEstimate";
import type { IPhotoRecovery } from "../../photo/IPhotoRecovery";
import { fitPhotoFace, photoFaceScale, type IPhotoFaceFit } from "../../photo/fit";
import type { IPhotoRegion } from "../../photo/runtime";
import { admitPhotoPortraits } from "./admitPhotoPortraits";
import { assemblePhotoParameters } from "./assemblePhotoParameters";
import { measureRecoveryHumanPhoto } from "./measureRecoveryHumanPhoto";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

export function fitPhotoObservations(
  request: IPhotoFitRequest,
): IAutoMovieResult<IPhotoRecovery, IAutoMovieRecoveryError.IAdmission, null> {
  const { views, portrait, baseline, appearance, stature } = request;
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (!views.length)
    errors.push(refuseRecoveryHumanPhoto("$input.views", 0, "at least one view", "Supply a marked photo."));
  const crops: Map<number, IPhotoRegion> = admitPhotoPortraits(
    views,
    portrait,
    errors,
  );
  const result: IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission, null> =
    measureRecoveryHumanPhoto(views, stature);
  if (!result.success) errors.push(...result.errors);
  if (!result.success || errors.length)
    return { success: false, value: null, errors };
  const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = result.value;
  const indices: number[] = Array.from(crops.keys());
  const fits: Map<number, IPhotoFaceFit> = new Map();
  let head: IAutoMovieHumanHeadIdentity = baseline.head;
  // Fit least preferred first. Each measured fit reads the preceding head only
  // for omitted fields. An assumed scale is allowed only for a single portrait.
  for (let i: number = indices.length - 1; i >= 0; --i) {
    const index: number = indices[i]!;
    const { face, marks } = views[index]!;
    if (!face) continue;
    const scale: number | undefined = photoFaceScale(
      marks,
      measurement.anatomy.stature,
    );
    if (portrait?.neutral && scale === undefined) continue;
    const fit: IPhotoFaceFit = fitPhotoFace(head, face, scale, portrait?.model, portrait);
    fits.set(index, fit);
    head = fit.head;
  }

  const primary: IPhotoFaceFit | undefined = portrait &&
    fits.get(portrait.index);
  const estimates: Map<string, IPhotoPartEstimate> = new Map();
  const part: IPhotoPart<"lips"> = portrait?.part ?? HUMAN_PHOTO_FACE;
  /** One scaled photo of the part in the state its conditions ask for, showing the measure that proves the scale. */
  function comparable(fit: IPhotoFaceFit): boolean {
    return fit.scale?.type === "measured" && fit.conditions.lips !== null &&
      fit.conditions.lips <= part.conditions.lips.maximum &&
      fit.estimates.some(({ field }: IPhotoPartEstimate): boolean => field === part.scale);
  }
  const sources: Record<string, number> = {};
  if (portrait?.neutral) {
    const ranges: Map<string, [number, number]> = new Map();
    for (const index of indices) {
      const fit: IPhotoFaceFit | undefined = fits.get(index);
      const path: string = `$input.views[${index}].face`;
      if (!fit || !comparable(fit)) {
        errors.push(
          refuseRecoveryHumanPhoto(
            path,
            index,
            "a calibrated frontal face with measured cheek width and closed lips",
            "Check the scale and landmarks or remove this portrait.",
          ),
        );
        continue;
      }
      for (const estimate of fit.estimates) {
        const { field, value } = estimate;
        const range: [number, number] | undefined = ranges.get(field);
        if (!range) {
          ranges.set(field, [value, value]);
          estimates.set(field, estimate);
          sources[field] = index;
        } else {
          if (range[1] - range[0] > portrait.neutral.tolerance) continue;
          range[0] = Math.min(range[0], value);
          range[1] = Math.max(range[1], value);
          if (range[1] - range[0] > portrait.neutral.tolerance)
            errors.push(refuseRecoveryHumanPhoto(
              path, value, `${field} spread within ${portrait.neutral.tolerance} mm`,
              "Verify the subject, expression, scale and landmarks in the selected photos.",
            ));
        }
      }
    }
    if (errors.length) return { success: false, value: null, errors };
  }

  return {
    ...result,
    value: {
      measurement,
      views: views.map(
        ({ type, marks }: IPhotoObservation): IPhotoMarks => ({
          type,
          marks: structuredClone(marks),
        }),
      ),
      face: portrait?.neutral
        ? Array.from(estimates.values())
        : (primary?.estimates ?? []),
      ...(portrait?.neutral ? { faceSources: sources } : {}),
      faceFindings: primary
        ? {
            scale: primary.scale,
            pose: primary.pose,
            conditions: primary.conditions,
            omissions: primary.omissions.filter(
              ({ field }) => !estimates.has(field),
            ),
          }
        : null,
      parameters: assemblePhotoParameters({
        baseline: { ...baseline, head },
        measurement,
        appearance,
      }),
    },
  };
}
