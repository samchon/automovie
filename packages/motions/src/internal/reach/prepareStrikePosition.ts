import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { polynomialThroughReads } from "../prepared-tracks/polynomialThroughReads";
import type { IStrikePosition } from "./IStrikePosition";

/**
 * Keep the drive's polynomial through contact, on every span from the
 * wind-up to the follow-through however finely the keys refine it. Add a
 * rest-to-rest unit for the difference between the prescribed travel and
 * each pair of wrist keys, as Henis and Flash (1991) superpose point-to-point
 * movements. Such offsets
 * include a target or attitude that changes between the keys. The unit has
 * zero endpoint velocity, preserving the drive's tangent at each join.
 * Each local power basis is written once, as in SciPy's PPoly.
 */
export function prepareStrikePosition(
  keys: readonly IHumanLimbKey[],
  { windup, time, through, direction, profile }: IStrikePosition,
): IAutoMovieMotionHumanPreparedCurve {
  const degree: 5 | 6 = profile.degree;
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const ease: number[] = polynomialThroughReads(
    Array.from({ length: 6 }, (_: unknown, i: number): number => share(i / 5)),
    1,
  );
  const coefficients: number[] = [];
  for (let i: number = 0; i < keys.length - 1; ++i) {
    const first: IHumanLimbKey = keys[i]!;
    const last: IHumanLimbKey = keys[i + 1]!;
    const span: number = last.time - first.time;
    const scales: readonly number[] = Array.from(
      { length: degree + 1 },
      (_: unknown, power: number): number => Math.pow(span, power),
    );
    const start: number = first.time - time;
    // Every span from the wind-up to the follow-through runs the drive, so
    // keys refined between them keep its rate and line at each join.
    const runs: boolean = first.time >= windup && last.time <= through;
    const initial: number = runs ? profile.along(start) : 0;
    const travel: number = runs ? profile.along(last.time - time) - initial : 0;
    const drive: readonly number[] = runs
      ? polynomialThroughReads(
          Array.from({ length: degree + 1 }, (_: unknown, j: number): number =>
            j === 0
              ? 0
              : j === degree
                ? travel
                : profile.along(start + (span * j) / degree) - initial,
          ),
          1,
        )
      : [];
    const from: IAutoMovieVector3 = first.goal.point;
    const to: IAutoMovieVector3 = last.goal.point;
    for (const axis of ["x", "y", "z"] as const) {
      const remainder: number = to[axis] - from[axis] - direction[axis] * travel;
      coefficients.push(from[axis]);
      for (let p: number = 1; p <= degree; ++p)
        coefficients.push(
          ((drive[p] ?? 0) * direction[axis] + (ease[p] ?? 0) * remainder) / scales[p]!,
        );
    }
  }
  return {
    times: keys.map(({ time }: IHumanLimbKey): number => time),
    width: 3,
    degree,
    coefficients,
  };
}
