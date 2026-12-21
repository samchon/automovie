import type { IPhotoModel } from "./IPhotoModel";
import { CONTROLS, FEATURES } from "./dimensions";

/** Check the untrusted JSON document before selecting regression columns. */
export function isPhotoModel(value: unknown): value is IPhotoModel {
  if (value === null || typeof value !== "object") return false;
  return "mean" in value && vector(value.mean, FEATURES) &&
    value.mean.every((x: number): boolean => x > 0) &&
    "scale" in value && vector(value.scale, FEATURES) &&
    value.scale.every((x: number): boolean => x > 0) &&
    "intercept" in value && vector(value.intercept, CONTROLS) &&
    value.intercept.every((x: number): boolean => x >= 0 && x <= 1) &&
    "gram" in value && matrix(value.gram, FEATURES) &&
    "cross" in value && matrix(value.cross, CONTROLS);
}

function matrix(value: unknown, rows: number): boolean {
  return Array.isArray(value) && value.length === rows &&
    value.every((row: unknown): boolean => vector(row, FEATURES));
}

function vector(value: unknown, length: number): value is number[] {
  // Detects float32 conversion overflow on untrusted JSON numbers.
  return Array.isArray(value) && value.length === length &&
    value.every((x: unknown): boolean => typeof x === "number" && Math.abs(Math.fround(x)) !== Infinity);
}
