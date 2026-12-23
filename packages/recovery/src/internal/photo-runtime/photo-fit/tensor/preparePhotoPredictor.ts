import type { IPhotoModel } from "./IPhotoModel";
import { CONTROLS, FEATURES, LEVELS } from "./dimensions";
import { solveWeights } from "./solveWeights";

/** Retain only the two complete view projections, never a photo or its partial mask. */
export function preparePhotoPredictor(
  model: IPhotoModel,
): (inputs: (number | null)[][]) => Promise<(number[] | null)[]> {
  let front: Weights | undefined;
  let paired: Weights | undefined;
  const bias = model.intercept.map(Math.fround);
  return (inputs: (number | null)[][]): Promise<(number[] | null)[]> =>
    Promise.resolve(
      project(model, inputs, bias, (columns: number[]): Weights => {
        if (columns.length === FEATURES) {
          if (paired === undefined) paired = projection(model, columns);
          return paired;
        }
        if (columns.length === LEVELS && columns[LEVELS - 1] === LEVELS - 1) {
          if (front === undefined) front = projection(model, columns);
          return front;
        }
        return projection(model, columns);
      }),
    );
}

type Weights = number[][] | null;

function projection(model: IPhotoModel, columns: number[]): Weights {
  return solveWeights(model, columns)?.map((axis) => axis.map(Math.fround)) ??
    null;
}

function project(
  model: IPhotoModel,
  inputs: (number | null)[][],
  bias: number[],
  select: (columns: number[]) => Weights,
): (number[] | null)[] {
  const result: (number[] | null)[] = new Array(inputs.length).fill(null);
  const projections = new Map<number, Weights>();
  for (let i = 0; i < inputs.length; ++i) {
    const row: (number | null)[] = inputs[i];
    if (row.length !== FEATURES) continue;
    let mask: number = 0;
    let front: number = 0;
    const values: number[] = [];
    for (let j = 0; j < FEATURES; ++j) {
      const x: number | null = row[j];
      if (x === null) continue;
      const width: number = Math.fround(x);
      const z: number = Math.fround((x - model.mean[j]) / model.scale[j]);
      // Detects float32 conversion or standardization overflow.
      if (width <= 0 || width === Infinity || Math.abs(z) === Infinity) {
        mask = 0;
        break;
      }
      if (j < LEVELS) ++front;
      mask |= 1 << j;
      values.push(z);
    }
    if (mask === 0 || front < CONTROLS) continue;
    let weights = projections.get(mask);
    if (weights === undefined) {
      const columns: number[] = [];
      for (let j = 0; j < FEATURES; ++j) if (mask & (1 << j)) columns.push(j);
      weights = select(columns);
      projections.set(mask, weights);
    }
    if (!weights) continue;
    // All 28 inputs fit in one TFJS CPU matMul block. Accumulate in double
    // precision and round at the matMul and add tensor boundaries.
    const fitted = weights.map((axis, j) => {
      let sum = 0;
      for (let k = 0; k < values.length; ++k) sum += axis[k] * values[k];
      return Math.fround(Math.fround(sum) + bias[j]);
    });
    // Detects float32 matMul accumulation overflow.
    if (fitted.every((value: number): boolean => Math.abs(value) !== Infinity))
      result[i] = fitted.map((value) => Math.max(0, Math.min(1, value)));
  }
  return result;
}
