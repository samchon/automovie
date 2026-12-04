import {
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { polynomialThroughReads } from "../../internal/prepared-tracks/polynomialThroughReads";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";

/** Add the observed submovements to a committed wrist path before playback. */
export function prepareHumanStrikeCorrection(
  units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  through: number,
  end: number,
): IStrikeCorrection {
  const total: IAutoMovieVector3 = units.reduce(
    (point, { displacement }): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(point, displacement),
    ORIGIN,
  );
  const read: ReturnType<typeof AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition> =
    AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition([
      ...units,
      {
        start: through,
        end,
        displacement: AutoMovieEngineVector3.scale(total, -1),
      },
    ]);
  const at = (t: number): IAutoMovieVector3 => read(ORIGIN, t);
  const starts: number[] = units.map(({ start }): number => start);
  return {
    at,
    add(curve: IAutoMovieMotionHumanPreparedCurve): IAutoMovieMotionHumanPreparedCurve {
      const degree: number = curve.degree;
      // On these cells the drive and every overlapping correction are
      // polynomials of degree at most that of the drive. Newton's forward
      // differences recover their summed coefficients from degree + 1 reads.
      const times: number[] = [...curve.times, ...starts]
        .sort((a, b): number => a - b)
        .filter((t, i, sorted): boolean => i === 0 || t > sorted[i - 1]!);
      const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(curve);
      const coefficients: number[] = times.slice(1).flatMap((last, i): number[] => {
        const first: number = times[i]!;
        const span: number = last - first;
        const values: IAutoMovieVector3[] = Array.from(
          { length: degree + 1 },
          (_, j): IAutoMovieVector3 => {
            const t: number = j === degree ? last : first + (j * span) / degree;
            return AutoMovieEngineVector3.add(position(t), at(t));
          },
        );
        return AXES.flatMap((axis): number[] =>
          polynomialThroughReads(values.map((point): number => point[axis]), span),
        );
      });
      return { ...curve, times, coefficients };
    },
  };
}

interface IStrikeCorrection {
  at(t: number): IAutoMovieVector3;
  add(curve: IAutoMovieMotionHumanPreparedCurve): IAutoMovieMotionHumanPreparedCurve;
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
