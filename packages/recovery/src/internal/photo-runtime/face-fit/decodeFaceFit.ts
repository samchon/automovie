import type { IFaceModel } from "./IFaceModel";

import { readGzipJson } from "../photo-fit/readGzipJson";
import { FACE_AXES, FACE_INPUTS } from "./faceProjection";

function vector(row: unknown, length: number): row is number[] {
  return Array.isArray(row) && row.length === length &&
    row.every(value => typeof value === "number" && Number.isFinite(value));
}

function valid(model: unknown): model is IFaceModel {
  const n = FACE_INPUTS.length;
  const m = FACE_AXES.length;
  return !!model && typeof model === "object" &&
    "mean" in model && vector(model.mean, n) && model.mean.every(x => x > 0) &&
    "scale" in model && vector(model.scale, n) && model.scale.every(x => x > 0) &&
    "intercept" in model && vector(model.intercept, m) && model.intercept.every(x => x >= 0 && x < 1) &&
    "maximum" in model && vector(model.maximum, m) && model.maximum.every(x => x >= 0 && x < 1) &&
    "weights" in model && Array.isArray(model.weights) && model.weights.length === m &&
    model.weights.every(row => vector(row, n)) &&
    "enabled" in model && Array.isArray(model.enabled) && model.enabled.length === m &&
    model.enabled.every(x => typeof x === "boolean") && model.enabled.some(Boolean);
}

/** Check the feature order and training channel before using downloaded coefficients. */
export async function decodeFaceFit(bytes: ArrayBuffer, stage: "preview" | "release"): Promise<IFaceModel> {
  const data = await readGzipJson(bytes);
  if (data && typeof data === "object" &&
      "version" in data && data.version === 1 &&
      "stage" in data && data.stage === stage &&
      "inputs" in data && JSON.stringify(data.inputs) === JSON.stringify(FACE_INPUTS) &&
      "axes" in data && JSON.stringify(data.axes) === JSON.stringify(FACE_AXES) &&
      "model" in data && valid(data.model))
    return data.model;
  throw new Error("Invalid or incompatible face coefficients.");
}
