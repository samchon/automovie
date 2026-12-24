import type { IPhotoModel } from "./IPhotoModel";

/** Check that the statistics of an untrusted JSON document agree in size and range. */
export function isPhotoModel(value: unknown): value is IPhotoModel {
  if (value === null || typeof value !== "object") return false;
  if (!("mean" in value &&
    vector(value.mean) &&
    value.mean.length > 0))
    return false;
  if (
    !("intercept" in value &&
    vector(value.intercept) &&
    value.intercept.length > 0)
  )
    return false;
  const features: number = value.mean.length;
  return value.mean.every((x: number): boolean => x > 0) &&
    "scale" in value && vector(value.scale, features) &&
    value.scale.every((x: number): boolean => x > 0) &&
    "gram" in value && matrix(value.gram, features, features) &&
    "cross" in value && matrix(value.cross, value.intercept.length, features);
}

function matrix(value: unknown, rows: number, columns: number): boolean {
  return Array.isArray(value) && value.length === rows &&
    value.every((row: unknown): boolean => vector(row, columns));
}

function vector(value: unknown, length?: number): value is number[] {
  // Detects float32 conversion overflow on untrusted JSON numbers.
  return Array.isArray(value) && (length === undefined ||
    value.length === length) &&
    value.every((x: unknown): boolean => typeof x === "number" && Math.abs(Math.fround(x)) !== Infinity);
}
