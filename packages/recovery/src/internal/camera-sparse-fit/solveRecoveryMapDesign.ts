import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFit,
} from "@automovie/interface";

import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";

/**
 * Solve the caller's original least-squares rows for one camera-coordinate
 * step.
 */
export function solveRecoveryMapDesign(
  design: readonly (readonly number[])[],
  right: readonly number[],
  minimumRatio: number,
  damping: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
): IAutoMovieRecoveryMapDesignFit {
  if (damping >= 0 && damping < Infinity) {
    // Finite nonnegative damping.
  } else throw new Error("camera-map: nonnegative damping required");
  const factor: IRecoveryDesignStep = factorRecoveryDesignStep(
    { rows: design, right },
    minimumRatio,
    budget,
  );
  return {
    step: factor.solve(damping).step,
    designRatio: factor.designRatio,
    gradient: factor.gradient,
  };
}
