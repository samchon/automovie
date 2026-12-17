import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPrepareHumanAdaptiveKnotsKnots } from "./IPrepareHumanAdaptiveKnotsKnots";
import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";
import type { IPrepareHumanAdaptiveKnotsProps } from "./IPrepareHumanAdaptiveKnotsProps";
import type { IPrepareHumanAdaptiveKnotsSeededKnots } from "./IPrepareHumanAdaptiveKnotsSeededKnots";
import { prepareHumanSeededKnotsResult } from "./prepareHumanSeededKnotsResult";

/** Return the first refused adaptive sample before constructing a trajectory. */
export function prepareHumanAdaptiveKnotsResult(
  props: IPrepareHumanAdaptiveKnotsProps,
): IAutoMovieResult.ISuccess<IPrepareHumanAdaptiveKnotsKnots, IAutoMovieMotionError>;
export function prepareHumanAdaptiveKnotsResult(
  props: Omit<IPrepareHumanAdaptiveKnotsProps, "evaluate"> & {
    evaluate(
      t: number,
    ): readonly number[] | IAutoMovieResult<readonly number[], IAutoMovieMotionError, null>;
  },
): IAutoMovieResult<IPrepareHumanAdaptiveKnotsKnots, IAutoMovieMotionError, null>;
export function prepareHumanAdaptiveKnotsResult(
  props: Omit<IPrepareHumanAdaptiveKnotsProps, "evaluate"> & {
    evaluate(
      t: number,
    ): readonly number[] | IAutoMovieResult<readonly number[], IAutoMovieMotionError, null>;
  },
): IAutoMovieResult<IPrepareHumanAdaptiveKnotsKnots, IAutoMovieMotionError, null> {
  const knots: ReturnType<typeof prepareHumanSeededKnotsResult<undefined>> =
    prepareHumanSeededKnotsResult<undefined>({
      ...props,
      evaluate: (
        t: number,
      ): IPrepareHumanAdaptiveKnotsPoint<undefined> | IAutoMovieResult<IPrepareHumanAdaptiveKnotsPoint<undefined>, IAutoMovieMotionError, null> => {
        const sampled: ReturnType<typeof props.evaluate> = props.evaluate(t);
        if (!("success" in sampled))
          return { values: [...sampled], payload: undefined };
        return sampled.success
          ? {
              ...sampled,
              value: { values: [...sampled.value], payload: undefined },
            }
          : sampled;
      },
    });
  if (!knots.success) return knots;
  const { times, values, trajectory }: IPrepareHumanAdaptiveKnotsSeededKnots<undefined> = knots.value;
  return {
    ...knots,
    value: { times, values, trajectory },
  };
}
