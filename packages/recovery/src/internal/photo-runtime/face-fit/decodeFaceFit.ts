import { readGzipJson } from "../photo-fit/readGzipJson";
import { FACE_FIT_VERSION } from "./FACE_FIT_VERSION";
import type { IFaceCoefficients } from "./IFaceCoefficients";
import type { IFaceModel } from "./IFaceModel";

/**
 * Read a coefficient document with the names it gives its inputs and fields.
 *
 * The version guards the meaning of the names. Their number and order belong to
 * the document.
 */
export async function decodeFaceFit(
  bytes: ArrayBuffer,
  stage: string,
): Promise<IFaceModel> {
  const data: unknown = await readGzipJson(bytes);
  if (data && typeof data === "object" &&
      "version" in data && data.version === FACE_FIT_VERSION &&
      "stage" in data && data.stage === stage &&
      "inputs" in data && names(data.inputs) &&
      "axes" in data && names(data.axes) &&
      "model" in data && valid(data.model, data.inputs.length, data.axes.length)) {
    const { mean, scale, intercept, weights, maximum, enabled } = data.model;
    return {
      inputs: data.inputs,
      axes: data.axes,
      mean,
      scale,
      intercept,
      weights,
      maximum,
      enabled,
    };
  }
  throw new Error("Invalid or incompatible face coefficients.");
}

/** A repeated name would leave one of its columns unread. */
function names(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((name: unknown): boolean => typeof name === "string") &&
    new Set(value).size === value.length;
}

function vector(row: unknown, length: number): row is number[] {
  return Array.isArray(row) && row.length === length &&
    row.every((value: unknown): boolean => typeof value === "number");
}

/** The unpenalized intercept is the mean fractional loss over the same training faces. */
function validLoss(
  intercept: unknown,
  maximum: unknown,
  axes: number,
): boolean {
  return vector(intercept, axes) && vector(maximum, axes) &&
    intercept.every((mean: number, i: number): boolean =>
      mean >= 0 && mean <= maximum[i]! && maximum[i]! < 1);
}

function valid(
  model: unknown,
  n: number,
  m: number,
): model is IFaceCoefficients {
  return !!model && typeof model === "object" &&
    "mean" in model && vector(model.mean, n) && model.mean.every((
      x: number,
    ): boolean => x > 0) &&
    "scale" in model && vector(model.scale, n) && model.scale.every((
      x: number,
    ): boolean => x > 0) &&
    "intercept" in model && "maximum" in model && validLoss(model.intercept, model.maximum, m) &&
    "weights" in model && Array.isArray(model.weights) && model.weights.length === m &&
    model.weights.every((row: unknown): boolean => vector(row, n)) &&
    "enabled" in model && Array.isArray(model.enabled) && model.enabled.length === m &&
    model.enabled.every((x: unknown): boolean => typeof x === "boolean") && model.enabled.some(Boolean);
}
