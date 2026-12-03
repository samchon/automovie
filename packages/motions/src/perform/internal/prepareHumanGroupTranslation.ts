import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";

/** Bind the displayed translation and its polynomial cells on film seconds. */
export function prepareHumanGroupTranslation(
  curve: IAutoMovieMotionHumanPreparedCurve | undefined,
  start: number,
): ITranslation {
  if (curve === undefined || curve.times.length === 1)
    return { keys: [], offset: () => ZERO, cell: () => FIXED };
  const read: (time: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(curve);
  const origin: IAutoMovieVector3 = read(start);
  return {
    ...prepareCurveCells(curve),
    offset: (time): IAutoMovieVector3 => {
      const current: IAutoMovieVector3 = read(time);
      return {
        x: current.x - origin.x,
        y: current.y - origin.y,
        z: current.z - origin.z,
      };
    },
  };
}

/** Bind a three-component angular curve's rate on each of its cells. */
export function prepareHumanGroupCurveRate(
  curve: IAutoMovieMotionHumanPreparedCurve,
): ICurveRate {
  const cells: ICurveCells = prepareCurveCells(curve);
  return {
    keys: cells.keys,
    rate: (window): number | undefined => bound(cells.cell(window.start), FIXED, window.end, 0),
  };
}

function prepareCurveCells(curve: IAutoMovieMotionHumanPreparedCurve): ICurveCells {
  const find: (time: number) => number = prepareFindPreparedSegment(curve);
  const { times, degree, coefficients } = curve;
  const stride: number = degree + 1;
  const cells: readonly ITranslationCell[] = times.slice(0, -1).map(
    (second, i): ITranslationCell => ({
      origin: second,
      axes: [0, 1, 2].map((axis): readonly number[] => {
        const start: number = (3 * i + axis) * stride;
        return coefficients.slice(start, start + stride);
      }),
    }),
  );
  return {
    keys: times,
    cell: (time): ITranslationCell =>
      time < times[0]! || time >= times.at(-1)! ? FIXED : cells[find(time)]!,
  };
}

/**
 * Bound relative motion on one cell of each displayed path. Shared powers
 * cancel before bounding a derivative. On different origins, the two bounds
 * add, as in FCL's conservative advancement.
 *
 * @see {@link https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/traversal/distance/shape_conservative_advancement_traversal_node-inl.h | FCL, BSD-3-Clause}
 */
export function prepareHumanGroupTravel(
  left: ITranslation,
  right: ITranslation,
  window: IAutoMovieMotionInterval,
  additionalSpeed: number = 0,
): AutoMovieEngineMotionBound.IWindow | undefined {
  const a: ITranslationCell = left.cell(window.start);
  const b: ITranslationCell = right.cell(window.start);
  const base: number | undefined = a.origin === b.origin
    ? additionalSpeed
    : bound(b, FIXED, window.end, additionalSpeed);
  if (base === undefined) return undefined;
  const speed: number | undefined =
    a.origin === b.origin
      ? bound(a, b, window.end, base)
      : bound(a, FIXED, window.end, base);
  if (speed === undefined) return undefined;
  const travel = AutoMovieEngineMotionBound.prepare([{ ...window, speed }]);
  if (!travel.success) return undefined;
  const covered = travel.value.prepareWindow(window);
  return covered.success ? covered.value : undefined;
}

function bound(
  left: ITranslationCell,
  right: ITranslationCell,
  end: number,
  initial: number,
): number | undefined {
  const extent: number = upper(Math.max(0, end - left.origin));
  let total: number = initial;
  for (const [axis, values] of left.axes.entries()) {
    const other: readonly number[] = right.axes[axis]!;
    let rate: number = 0;
    for (let p: number = Math.max(values.length, other.length) - 1; p > 0; --p) {
      const own: number = values[p] ?? 0;
      const opposite: number = other[p] ?? 0;
      const next: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        0,
        [p, rate],
        [upper(Math.abs(own - opposite)), extent],
      );
      if (next === undefined) return undefined;
      rate = next;
    }
    const next: number | undefined = AutoMovieEngineMotionBound.chainSpeed(total, [1], [rate]);
    if (next === undefined) return undefined;
    total = next;
  }
  return total;
}

function upper(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}

interface ITranslation extends ICurveCells {
  offset: (time: number) => IAutoMovieVector3;
}

interface ICurveCells {
  keys: readonly number[];
  cell: (time: number) => ITranslationCell;
}

interface ICurveRate {
  keys: readonly number[];
  rate: (window: IAutoMovieMotionInterval) => number | undefined;
}

interface ITranslationCell {
  origin: number;
  axes: readonly (readonly number[])[];
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const FIXED: ITranslationCell = { origin: 0, axes: [[], [], []] };
