import type { IPhotoControlErrors } from "../IPhotoControlErrors";
import type { IPhotoFit } from "../IPhotoFit";
import type { IPhotoFitReader } from "../IPhotoFitReader";
import { selectPhotoErrors } from "../selectPhotoErrors";
import type { IPhotoModel } from "./IPhotoModel";
import { solveWeights } from "./solveWeights";

/**
 * Retain only the projections of complete tested view sets, never a photo or
 * its partial mask. Preparation is deferred until the first non-empty
 * prediction so layout-only reads perform no predictor column scans.
 */
export function preparePhotoPredictor(
  fit: IPhotoFit,
): IPhotoFitReader["predict"] {
  let prepared: IPreparedPredictor | undefined;
  function prepare(): IPreparedPredictor {
    const { model, levels, views } = fit;
    const bias: number[] = model.intercept.map(Math.fround);
    // Precompute which tested view sets require each view so missing required views bail early.
    const requiredByView: number[][] = views.map((view: string): number[] =>
      fit.errors.flatMap((row: IPhotoControlErrors, idx: number): number[] =>
        row.views.includes(view) ? [idx] : [],
      ),
    );
    const complete: Map<string, number[]> = new Map(
      fit.errors.map((row: IPhotoControlErrors): [string, number[]] => {
        const columns: number[] = model.mean.flatMap(
          (_: number, j: number): number[] =>
            row.views.includes(views[Math.floor(j / levels.length)]!) ? [j] : [],
        );
        return [columns.join(), columns];
      }),
    );
    return { bias, requiredByView, complete, kept: new Map() };
  }
  return (inputs, selected): Promise<(number[] | null)[]> => {
    if (inputs.length === 0) return Promise.resolve([]);
    if (fit.errors.length === 0)
      return Promise.resolve(inputs.map((): null => null));
    const state: IPreparedPredictor = (prepared ??= prepare());
    const { model, penalty } = fit;
    return Promise.resolve(
      project(
        fit,
        state.bias,
        state.requiredByView,
        inputs,
        (key: string, columns: number[]): Weights => {
          if (!state.complete.has(key))
            return projection(model, columns, penalty);
          let weights: Weights | undefined = state.kept.get(key);
          if (weights === undefined) {
            weights = projection(model, columns, penalty);
            state.kept.set(key, weights);
          }
          return weights;
        },
        selected,
      ),
    );
  };
}

interface IPreparedPredictor {
  readonly bias: readonly number[];
  readonly requiredByView: readonly (readonly number[])[];
  readonly complete: ReadonlyMap<string, readonly number[]>;
  readonly kept: Map<string, Weights>;
}

type Weights = number[][] | null;

function projection(
  model: IPhotoModel,
  columns: number[],
  penalty: number,
): Weights {
  return solveWeights(model, columns, penalty)?.map((
    axis: number[],
  ): number[] => axis.map(Math.fround)) ??
    null;
}

function project(
  fit: IPhotoFit,
  bias: readonly number[],
  requiredByView: readonly (readonly number[])[],
  inputs: (number | null)[][],
  select: (key: string, columns: number[]) => Weights,
  selected?: (errors: IPhotoControlErrors) => void,
): (number[] | null)[] {
  const { model, controls } = fit;
  const projections: Map<string, Weights> = new Map();
  const errorCount: number = fit.errors.length;
  return inputs.map((row: (number | null)[]): number[] | null => {
    if (row.length !== model.mean.length || errorCount === 0) return null;
    // Read each width once. Bail immediately once no tested view set remains feasible.
    const columns: number[] = [];
    const values: number[] = [];
    const counts = new Map<string, number>();
    const stride = fit.levels.length;
    const eliminated: Uint8Array = new Uint8Array(errorCount);
    let remaining: number = errorCount;
    for (const [i, view] of fit.views.entries()) {
      const before = columns.length;
      const end = (i + 1) * stride;
      for (let j = i * stride; j < end; ++j) {
        const x = row[j];
        if (x === null) continue;
        columns.push(j);
        values.push(x!);
      }
      const observed: number = columns.length - before;
      counts.set(view, observed);
      if (observed === 0) {
        for (const errIdx of requiredByView[i]!) {
          if (eliminated[errIdx] === 0) {
            eliminated[errIdx] = 1;
            if (--remaining === 0) return null;
          }
        }
      }
    }
    const errors = selectPhotoErrors(fit, counts);
    if (errors === null) return null;
    for (let k = 0; k < columns.length; ++k) {
      const j = columns[k]!;
      const x = values[k]!;
      const width: number = Math.fround(x);
      const z: number = Math.fround((x - model.mean[j]!) / model.scale[j]!);
      // Detects float32 conversion or standardization overflow.
      if (width <= 0 || width === Infinity || Math.abs(z) === Infinity)
        return null;
      values[k] = z;
    }
    const key: string = columns.join();
    let weights: Weights | undefined = projections.get(key);
    if (weights === undefined) {
      weights = select(key, columns);
      projections.set(key, weights);
    }
    if (!weights) return null;
    // The inputs fit in one TFJS CPU matMul block. Accumulate in double
    // precision and round at the matMul and add tensor boundaries.
    const fitted: number[] = weights.map((
      axis: number[],
      i: number,
    ): number => {
      let sum: number = 0;
      for (let k: number = 0; k < values.length; ++k)
        sum += axis[k]! * values[k]!;
      return Math.fround(Math.fround(sum) + bias[i]!);
    });
    // Detects float32 matMul accumulation overflow.
    if (!fitted.every((value: number): boolean => Math.abs(value) !== Infinity))
      return null;
    selected?.(errors);
    return fitted.map((value: number, i: number): number =>
      Math.max(controls[i]!.minimum, Math.min(controls[i]!.maximum, value)));
  });
}
