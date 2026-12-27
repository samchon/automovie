import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

/**
 * Give joints of several paths that differ only by rounding one common phase.
 *
 * Curves of one shape at different heights have the same joints, but each adds
 * up its own widths. A grid through them would get a column between two copies
 * of one joint that no number can divide. How far two copies can lie apart
 * follows from the coordinates: each width is the distance of two rounded
 * points, as a share of the length of its path. So it grows with the distance
 * of the path from the origin and falls with its length. The common phases are
 * multiples of a power of two, so their differences add up again without
 * rounding.
 *
 * @param paths Open curves whose widths cover the unit interval.
 */
export function settleRecoveryOpenPhases(
  paths: readonly IAutoMovieCubicBezierCurve64[],
): IAutoMovieCubicBezierCurve64[] {
  const joints: IJoint[] = paths.flatMap(
    (
      { phaseIntervals }: IAutoMovieCubicBezierCurve64,
      path: number,
    ): IJoint[] => {
      let phase: number = 0;
      return phaseIntervals.slice(0, -1).map(
        (width: number, i: number): IJoint => {
          phase += width;
          return { path, joint: i + 1, phase };
        },
      );
    },
  );
  joints.sort((a: IJoint, b: IJoint): number => a.phase - b.phase);
  // Two paths are compared, and each copy can be off by its own bound.
  const rounding: number =
    2 *
      paths.reduce((most: number, path): number => Math.max(most, boundPhase(path)), 0);
  const settled: number[][] = paths.map(
    ({ phaseIntervals }: IAutoMovieCubicBezierCurve64): number[] => [
      0,
      ...phaseIntervals.slice(1).map((): number => 0),
      1,
    ],
  );
  let common: number = 0,
    last: number = -Infinity;
  let holders: Set<number> = new Set();
  for (const { path, joint, phase } of joints) {
    if (phase - last > rounding || holders.has(path)) {
      common = Math.round(phase / PHASE_STEP) * PHASE_STEP;
      holders = new Set();
    }
    last = phase;
    holders.add(path);
    settled[path]![joint] = common;
  }
  return paths.map(
    (
      path: IAutoMovieCubicBezierCurve64,
      i: number,
    ): IAutoMovieCubicBezierCurve64 => ({
      ...path,
      phaseIntervals: settled[i]!.slice(1).map(
        (phase: number, k: number): number => phase - settled[i]![k]!,
      ),
    }),
  );
}

/**
 * The largest error of a summed phase of one path.
 *
 * A width is off by the rounding of both its ends, which have 16 roundings of
 * the farthest coordinate each: three rounds of three means, and the change of
 * unit. The sum adds the errors of all widths and one rounding for each.
 */
function boundPhase({ spans }: IAutoMovieCubicBezierCurve64): number {
  let far: number = 0,
    length: number = 0;
  for (const span of spans) {
    const [from, , , to]: AutoMovieCubicBezierControls3 = span;
    length +=
      AutoMovieGeometryMath.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    for (const point of span)
      far = point.reduce(
        (most: number, x: number): number => Math.max(most, Math.abs(x)),
        far,
      );
  }
  return length === 0
    ? 0
    : Number.EPSILON * spans.length * (1 + (32 * far) / length);
}

/** Coarse enough to leave eight bits to the sums, fine enough to move no joint that can be seen. */
const PHASE_STEP: number = 256 * Number.EPSILON;

interface IJoint {
  path: number;
  joint: number;
  phase: number;
}
