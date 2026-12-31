import type { IAutoMovieMetaball } from "@automovie/interface";

import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresModel } from "../least-squares/IRecoveryLeastSquaresModel";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { concludeRecoveryModel } from "../least-squares/concludeRecoveryModel";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballObjective } from "./IMetaballObjective";
import type { IMetaballSurface } from "./IMetaballSurface";
import { factorMetaballField } from "./factorMetaballField";
import { measureMetaballField } from "./measureMetaballField";
import { moveMetaball } from "./moveMetaball";
import { prepareMetaballTrials } from "./prepareMetaballTrials";

/**
 * Refine some balls of a field together and keep the others.
 *
 * @param measured The start.
 * @param free Indices of the balls that may change.
 * @param indifference Decrease of the cost that is not worth another step. Zero
 *   refines to the end.
 */
export function refineMetaballField(
  balls: readonly IAutoMovieMetaball.IBall[],
  measured: IMetaballEvaluation,
  free: readonly number[],
  objective: IMetaballObjective,
  surface: Pick<IMetaballSurface, "distance" | "inside">,
  maxIterations: number,
  indifference: number,
  cancelled: () => boolean,
): IRecoveryLeastSquaresFit<readonly IAutoMovieMetaball.IBall[], IMetaballEvaluation, true> {
  const size: number = objective.hardness === null ? 5 : 4;
  let trials: ReturnType<typeof prepareMetaballTrials> | undefined;
  return refineRecoveryLeastSquares<
    readonly IAutoMovieMetaball.IBall[],
    IMetaballEvaluation,
    number[],
    true
  >(
    balls,
    measured,
    {
      evaluate: (
        state: readonly IAutoMovieMetaball.IBall[],
      ): IMetaballEvaluation | null => {
        if (free.length < balls.length && maxIterations > 1)
          trials ??= prepareMetaballTrials(balls, free, measured, objective);
        return measureMetaballField(state, objective, trials?.(state));
      },
      factor: (
        state: readonly IAutoMovieMetaball.IBall[],
        evaluation: IMetaballEvaluation,
      ): IRecoveryLeastSquaresModel<number[]> => {
        const model: IRecoveryLeastSquaresModel<number[]> =
          factorMetaballField(
            state, free, evaluation, objective,
            trials && evaluation !== measured ? measured : undefined,
          );
        return indifference > 0
          ? concludeRecoveryModel(
              model,
              RECOVERY_LEAST_SQUARES_RULES.damping,
              indifference,
            )
          : model;
      },
      move: (
        state: readonly IAutoMovieMetaball.IBall[],
        step: number[],
      ): readonly IAutoMovieMetaball.IBall[] | null => {
        const next: IAutoMovieMetaball.IBall[] = [...state];
        for (const [order, index] of free.entries()) {
          const moved: IAutoMovieMetaball.IBall | null = moveMetaball(
            state[index]!,
            step.slice(size * order, size * (order + 1)),
            surface,
          );
          if (moved === null) return null;
          next[index] = moved;
        }
        return next;
      },
      poll: (): true | undefined => (cancelled() ? true : undefined),
    },
    maxIterations,
    RECOVERY_LEAST_SQUARES_RULES,
  );
}
