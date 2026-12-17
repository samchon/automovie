import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
  { windup, time, through, direction, profile, chamber, shin }: IStrikePosition,
): IAutoMovieMotionHumanPreparedCurve {
  const degree: 5 | 6 = profile.degree;
  const { share }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const ease: number[] = polynomialThroughReads(
    Array.from({ length: 6 }, (_: unknown, i: number): number => share(i / 5)),
    1,
  );
  const coefficients: number[] = [];
  // Drake a09e1934c7ef, CalcJacobianTranslationalVelocity. For a material
  // point K + s(A - K), the ankle needs (1/s - 1)(v - K') in addition
  // to the drive velocity v. Differentiate the quadratic through the three
  // neighbouring world knee positions, including the moving hip.
  let extra: IAutoMovieVector3 | undefined;
  if (shin !== undefined && shin.share !== 1) {
    const index: number = keys.findIndex((key) => key.time === time);
    const before: IHumanLimbKey = keys[index - 1]!;
    const at: IHumanLimbKey = keys[index]!;
    const after: IHumanLimbKey = keys[index + 1]!;
    const left: number = time - before.time;
    const right: number = after.time - time;
    const rate: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(at.goal.bend, before.goal.bend),
        right / (left * (left + right)),
      ),
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(after.goal.bend, at.goal.bend),
        left / (right * (left + right)),
      ),
    );
    extra = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(AutoMovieCoreVector3.scale(direction, shin.speed), rate),
      1 / shin.share - 1,
    );
  }
  // Adjacent spans share their exact boundary. Keep only the previous
  // endpoint of the same law and never carry it between preparations.
  let chamberEnd: IAutoMovieVector3 | undefined;
  let driveEnd: number | undefined;
  for (let i: number = 0; i < keys.length - 1; ++i) {
    const first: IHumanLimbKey = keys[i]!;
    const last: IHumanLimbKey = keys[i + 1]!;
    const span: number = last.time - first.time;
    const scales: number[] = [1];
    for (let power: number = 1; power <= degree; ++power)
      scales.push(scales[power - 1]! * span);
    // Quintic Hermite basis for one endpoint tangent. Position and
    // acceleration are unchanged on both sides of the contact.
    const tangent: readonly number[] | undefined = extra === undefined
      ? undefined
      : first.time === time
        ? [0, 1, 0, -6, 8, -3]
        : last.time === time
          ? [0, 0, 0, -4, 7, -3]
          : undefined;
    const start: number = first.time - time;
    // Every span from the wind-up to the follow-through runs the drive, so
    // keys refined between them keep its rate and line at each join.
    const shaped: readonly IAutoMovieVector3[] | undefined =
      chamber !== undefined && first.time >= windup && last.time <= time
        ? Array.from(
            { length: degree + 1 },
            (_: unknown, j: number): IAutoMovieVector3 =>
              j === 0 && chamberEnd !== undefined
                ? chamberEnd
                : chamber(
                    j === degree ? last.time : first.time + (span * j) / degree,
                  ),
          )
        : undefined;
    const runs: boolean = shaped === undefined &&
      first.time >= windup &&
      last.time <= through;
    chamberEnd = shaped?.[degree];
    const initial: number = runs ? (driveEnd ?? profile.along(start)) : 0;
    driveEnd = runs ? profile.along(last.time - time) : undefined;
    const travel: number = driveEnd === undefined ? 0 : driveEnd - initial;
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
      const along: number = shaped === undefined
        ? direction[axis] * travel
        : shaped.at(-1)![axis] - shaped[0]![axis];
      const profileOnAxis: readonly number[] | undefined = shaped === undefined
        ? undefined
        : polynomialThroughReads(
            shaped.map((sample) => sample[axis] - shaped[0]![axis]),
            1,
          );
      const remainder: number = to[axis] - from[axis] - along;
      const offset: number = tangent === undefined ? 0 : span * extra![axis];
      coefficients.push(from[axis]);
      for (let p: number = 1; p <= degree; ++p)
        coefficients.push(
          ((profileOnAxis?.[p] ?? (drive[p] ?? 0) * direction[axis]) +
            (ease[p] ?? 0) * remainder + (tangent?.[p] ?? 0) * offset) / scales[p]!,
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
