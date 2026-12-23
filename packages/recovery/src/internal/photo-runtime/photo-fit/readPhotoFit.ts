import type { IPhotoFit } from "./IPhotoFit";
export type { IPhotoFit } from "./IPhotoFit";

import { isPhotoModel } from "./tensor/isPhotoModel";
import { CONTROLS } from "./tensor/dimensions";
import { PHOTO_FIT_LEVELS } from "./PHOTO_FIT_LEVELS";

/** Validate both the regression and the feature order before applying it. */
export function readPhotoFit(
  data: unknown,
  stage: "preview" | "release",
): IPhotoFit {
  if (data && typeof data === "object" &&
      "version" in data && data.version === 1 &&
      "stage" in data && data.stage === stage &&
      "levels" in data && sameNumbers(data.levels, PHOTO_FIT_LEVELS) &&
      "model" in data && isPhotoModel(data.model) &&
      "front" in data && errors(data.front) &&
      "paired" in data && errors(data.paired))
    return { model: data.model, front: data.front, paired: data.paired };
  throw new Error("Invalid or incompatible photo fit coefficients.");
}

function sameNumbers(value: unknown, expected: readonly number[]): boolean {
  if (!Array.isArray(value) || value.length !== expected.length) return false;
  for (let i: number = 0; i < expected.length; ++i)
    if (value[i] !== expected[i]) return false;
  return true;
}

function errors(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === CONTROLS &&
    value.every((x: unknown): boolean => typeof x === "number" && x >= 0 && x <= 1);
}
