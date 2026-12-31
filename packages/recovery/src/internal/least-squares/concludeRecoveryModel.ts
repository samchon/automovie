import type { IRecoveryLeastSquaresModel } from "./IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";

/**
 * Close a linearization whose next step gains too little to be worth taking.
 *
 * The gain is read from the solution at one damping. A model that stays open
 * hands that solution to the first solve that asks for the same damping and
 * solves every later request anew, so no solution is shared by two readers.
 *
 * @param damping Damping at which the gain is read.
 * @param indifference Largest predicted decrease of the cost that does not
 *   matter.
 * @returns The model with a zero gradient where the gain does not matter.
 */
export function concludeRecoveryModel<
  Step,
  Model extends IRecoveryLeastSquaresModel<Step>,
>(model: Model, damping: number, indifference: number): Model {
  let probed: IRecoveryLeastSquaresStep<Step> | null = model.solve(damping);
  if (probed.predicted <= indifference) return { ...model, gradient: 0 };
  return {
    ...model,
    solve: (asked: number): IRecoveryLeastSquaresStep<Step> => {
      if (asked !== damping || probed === null) return model.solve(asked);
      const first: IRecoveryLeastSquaresStep<Step> = probed;
      probed = null;
      return first;
    },
  };
}
