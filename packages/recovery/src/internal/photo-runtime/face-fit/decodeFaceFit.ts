import { readGzipJson } from "../photo-fit/readGzipJson";
import { FACE_FIT_VERSION } from "./FACE_FIT_VERSION";
import type { IFaceModel } from "./IFaceModel";
import { FACE_AXES, FACE_INPUTS } from "./faceProjection";

/** Check the version, feature order and training channel before using downloaded coefficients. */
export async function decodeFaceFit(
  bytes: ArrayBuffer,
  stage: "preview" | "release",
): Promise<IFaceModel> {
  const data = await readGzipJson(bytes);
  if (data && typeof data === "object" &&
      "version" in data && data.version === FACE_FIT_VERSION &&
      "stage" in data && data.stage === stage &&
      "inputs" in data && sameStrings(data.inputs, FACE_INPUTS) &&
      "axes" in data && sameStrings(data.axes, FACE_AXES) &&
      "model" in data && valid(data.model))
    return data.model;
  throw new Error("Invalid or incompatible face coefficients.");
}

function sameStrings(value: unknown, expected: readonly string[]): boolean {
  if (!Array.isArray(value) || value.length !== expected.length) return false;
  for (let i: number = 0; i < expected.length; ++i)
    if (value[i] !== expected[i]) return false;
  return true;
}

function vector(row: unknown, length: number): row is number[] {
  return Array.isArray(row) && row.length === length &&
    row.every((value) => typeof value === "number");
}

/** The unpenalized intercept is the mean fractional loss over the same training faces. */
function validLoss(intercept: unknown, maximum: unknown): boolean {
  return vector(intercept, FACE_AXES.length) && vector(maximum, FACE_AXES.length) &&
    intercept.every((mean: number, i: number): boolean =>
      mean >= 0 && mean <= maximum[i] && maximum[i] < 1);
}

function valid(model: unknown): model is IFaceModel {
  const n = FACE_INPUTS.length;
  const m = FACE_AXES.length;
  return !!model && typeof model === "object" &&
    "mean" in model && vector(model.mean, n) && model.mean.every((x) => x > 0) &&
    "scale" in model && vector(model.scale, n) && model.scale.every((x) => x > 0) &&
    "intercept" in model && "maximum" in model && validLoss(model.intercept, model.maximum) &&
    "weights" in model && Array.isArray(model.weights) && model.weights.length === m &&
    model.weights.every((row) => vector(row, n)) &&
    "enabled" in model && Array.isArray(model.enabled) && model.enabled.length === m &&
    model.enabled.every((x) => typeof x === "boolean") && model.enabled.some(Boolean);
}
