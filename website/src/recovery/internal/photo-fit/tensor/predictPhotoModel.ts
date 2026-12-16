import { AutoMovieCoreMath } from "@automovie/core";
import "@tensorflow/tfjs-backend-cpu";
import { add, matMul, ready, tidy, type Tensor2D } from "@tensorflow/tfjs-core";
import { Singleton } from "tstl";

import type { IPhotoModel } from "./IPhotoModel";
import { CONTROLS, FEATURES, LEVELS } from "./dimensions";

interface IBatch {
  columns: number[];
  rows: number[][];
  indices: number[];
}

type Weights = number[][] | null;

/** Retain only the two complete view projections, never a photo or its partial mask. */
export function preparePhotoPredictor(model: IPhotoModel) {
  const front = new Singleton(() => solveWeights(model, indices(LEVELS)));
  const paired = new Singleton(() => solveWeights(model, indices(FEATURES)));
  return (inputs: (number | null)[][]): Promise<(number[] | null)[]> =>
    project(model, inputs, columns => {
      if (columns.length === FEATURES) return paired.get();
      if (columns.length === LEVELS && columns[LEVELS - 1] === LEVELS - 1) return front.get();
      return solveWeights(model, columns);
    });
}

function indices(length: number): number[] {
  return Array.from({ length }, (_, i) => i);
}

export function solveWeights(model: Pick<IPhotoModel, "gram" | "cross">, columns: number[]): Weights {
  // Hoerl & Kennard (1970), Ridge Regression. With standardized columns,
  // alpha = 1 keeps duplicate levels solvable. The intercept is unpenalized.
  const solve = AutoMovieCoreMath.prepareLinearSystem(columns.map((i: number): number[] =>
    columns.map((j: number): number => model.gram[i][j] + (i === j ? 1 : 0))));
  return solve ? model.cross.map(axis => solve(columns.map(j => axis[j]))) : null;
}

/**
 * Estimate synthetic sliders from the available silhouette widths.
 *
 * Null omits a level entirely. Require at least one front observation per
 * requested control as a coverage floor, which cannot guarantee uniqueness.
 * A side view adds evidence but cannot replace the front. Invalid rows or
 * unrepresentable fits return null in their original positions.
 */
export function predictPhotoModel(
  model: IPhotoModel,
  inputs: (number | null)[][],
): Promise<(number[] | null)[]> {
  return preparePhotoPredictor(model)(inputs);
}

async function project(
  model: IPhotoModel,
  inputs: (number | null)[][],
  select: (columns: number[]) => Weights,
): Promise<(number[] | null)[]> {
  const result: (number[] | null)[] = Array(inputs.length).fill(null);
  const batches: Map<number, IBatch> = new Map();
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
      if (!(width > 0 && Number.isFinite(width) && Number.isFinite(z))) {
        mask = 0;
        break;
      }
      if (j < LEVELS) ++front;
      mask |= 1 << j;
      values.push(z);
    }
    if (mask === 0 || front < CONTROLS) continue;
    let batch: IBatch | undefined = batches.get(mask);
    if (!batch) {
      const columns: number[] = [];
      for (let j = 0; j < FEATURES; ++j) if (mask & (1 << j)) columns.push(j);
      batch = { columns, rows: [], indices: [] };
      batches.set(mask, batch);
    }
    batch.rows.push(values);
    batch.indices.push(i);
  }
  if (batches.size === 0) return result;
  await ready();
  for (const { columns, rows, indices } of batches.values()) {
    const weights = select(columns);
    if (!weights) continue;
    const fitted: number[][] = tidy((): number[][] =>
      add<Tensor2D>(matMul(rows, weights, false, true), model.intercept).arraySync());
    for (let i = 0; i < fitted.length; ++i)
      if (fitted[i].every(Number.isFinite))
        result[indices[i]] = fitted[i].map((value: number): number => Math.max(0, Math.min(1, value)));
  }
  return result;
}
