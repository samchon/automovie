import type { IPhotoControlErrors } from "../IPhotoControlErrors";
import type { IPhotoFit } from "../IPhotoFit";
import type { IPhotoFitReader } from "../IPhotoFitReader";
import { selectPhotoErrors } from "../selectPhotoErrors";
import type { IPhotoModel } from "./IPhotoModel";
import { solveWeights } from "./solveWeights";

/**
 * Retain only the projections of complete tested view sets, never a photo or
 * its partial mask. Metadata and projection setup are deferred until a row
 * passes length, coverage and finite-input checks so layout-only and rejected
 * calls perform zero projection setup.
 */
export function preparePhotoPredictor(
  fit: IPhotoFit,
): IPhotoFitReader["predict"] {
  let requiredByView: number[][] | undefined;
  let projectionState: IPreparedProjection | undefined;

  function ensureRequiredByView(): readonly (readonly number[])[] {
    if (requiredByView === undefined) {
      requiredByView = fit.views.map((view: string): number[] =>
        fit.errors.flatMap((row: IPhotoControlErrors, idx: number): number[] =>
          row.views.includes(view) ? [idx] : [],
        ),
      );
    }
    return requiredByView;
  }

  function ensureProjectionState(): IPreparedProjection {
    if (projectionState === undefined) {
      const { model, levels, views } = fit;
      const bias: number[] = model.intercept.map(Math.fround);
      const stride: number = levels.length;
      const featureCount: number = model.mean.length;
      const complete: Set<string> = new Set(
        fit.errors.map((row: IPhotoControlErrors): string => {
          const columns: number[] = [];
          for (let i: number = 0; i < views.length; ++i) {
            if (!row.views.includes(views[i]!)) continue;
            const start: number = i * stride;
            const end: number = Math.min(start + stride, featureCount);
            for (let j: number = start; j < end; ++j) columns.push(j);
          }
          return columns.join();
        }),
      );
      projectionState = { bias, complete, kept: new Map() };
    }
    return projectionState;
  }

  return (inputs, selected): Promise<(number[] | null)[]> => {
    if (inputs.length === 0) return Promise.resolve([]);
    if (fit.errors.length === 0)
      return Promise.resolve(inputs.map((): null => null));
    const { model, penalty } = fit;
    return Promise.resolve(
      project(
        fit,
        ensureRequiredByView,
        ensureProjectionState,
        inputs,
        (state: IPreparedProjection, key: string, columns: number[]): Weights => {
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

interface IPreparedProjection {
  readonly bias: readonly number[];
  readonly complete: ReadonlySet<string>;
  readonly kept: Map<string, Weights>;
}

type Weights = number[][] | null;

function projection(
  model: IPhotoModel,
  columns: number[],
  penalty: number,
): Weights {
  const solved: number[][] | null = solveWeights(model, columns, penalty);
  if (solved === null) return null;
  const weights: number[][] = new Array<number[]>(solved.length);
  for (let i: number = 0; i < solved.length; ++i) {
    const axis: number[] = solved[i]!;
    const rounded: number[] = new Array<number>(axis.length);
    for (let k: number = 0; k < axis.length; ++k) {
      const value: number = Math.fround(axis[k]!);
      if (!Number.isFinite(value)) return null;
      rounded[k] = value;
    }
    weights[i] = rounded;
  }
  return weights;
}

function project(
  fit: IPhotoFit,
  getRequiredByView: () => readonly (readonly number[])[],
  getProjectionState: () => IPreparedProjection,
  inputs: (number | null)[][],
  select: (
    state: IPreparedProjection,
    key: string,
    columns: number[],
  ) => Weights,
  selected?: (errors: IPhotoControlErrors) => void,
): (number[] | null)[] {
  const { model, controls } = fit;
  const projections: Map<string, Weights> = new Map();
  const errorCount: number = fit.errors.length;
  const expectedLength: number = model.mean.length;
  return inputs.map((row: (number | null)[]): number[] | null => {
    if (row.length !== expectedLength || errorCount === 0) return null;
    const requiredByView: readonly (readonly number[])[] = getRequiredByView();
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
      if (!(width > 0) || !Number.isFinite(width)) return null;
      const z: number = Math.fround((x - model.mean[j]!) / model.scale[j]!);
      // Detects float32 conversion or standardization overflow/NaN.
      if (!Number.isFinite(z)) return null;
      values[k] = z;
    }
    const state: IPreparedProjection = getProjectionState();
    const key: string = columns.join();
    let weights: Weights | undefined = projections.get(key);
    if (weights === undefined) {
      weights = select(state, key, columns);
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
      return Math.fround(Math.fround(sum) + state.bias[i]!);
    });
    // Detects float32 matMul accumulation overflow or NaN before selecting errors.
    if (!fitted.every((value: number): boolean => Number.isFinite(value)))
      return null;
    selected?.(errors);
    return fitted.map((value: number, i: number): number =>
      Math.max(controls[i]!.minimum, Math.min(controls[i]!.maximum, value)));
  });
}
