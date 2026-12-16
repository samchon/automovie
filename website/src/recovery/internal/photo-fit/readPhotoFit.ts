import { type IPhotoModel, isPhotoModel } from "./tensor";
import { CONTROLS } from "./tensor/dimensions";
import { PHOTO_FIT_LEVELS } from "./PHOTO_FIT_LEVELS";

export interface IPhotoFit {
  model: IPhotoModel;
  front: number[];
  paired: number[];
}

/** Validate both the regression and the feature order before applying it. */
export function readPhotoFit(data: unknown, stage: "preview" | "release"): IPhotoFit {
  if (data && typeof data === "object" &&
      "version" in data && data.version === 1 &&
      "stage" in data && data.stage === stage &&
      "levels" in data && JSON.stringify(data.levels) === JSON.stringify(PHOTO_FIT_LEVELS) &&
      "model" in data && isPhotoModel(data.model) &&
      "front" in data && errors(data.front) &&
      "paired" in data && errors(data.paired))
    return { model: data.model, front: data.front, paired: data.paired };
  throw new Error("Invalid or incompatible photo fit coefficients.");
}

function errors(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === CONTROLS &&
    value.every((x: unknown): boolean => typeof x === "number" && x >= 0 && x <= 1);
}
