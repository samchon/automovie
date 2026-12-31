import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryError,
} from "../contracts";

import type { IRecoveryChartLeafBlock } from "./IRecoveryChartLeafBlock";
import { createRecoveryChartFitSystem } from "./createRecoveryChartFitSystem";
import { prepareRecoveryChartFit } from "./prepareRecoveryChartFit";

/** Admit one chart fit and assemble its normal equations with their rank. */
export function prepareRecoveryChartFitSystem(
  input: IAutoMovieRecoveryChartFit.IInput,
  retained?: Map<string, IRecoveryChartLeafBlock>,
): IAutoMovieResult<IAssembledFit, IAutoMovieRecoveryError.IAdmission, null> {
  const prepared: ReturnType<typeof prepareRecoveryChartFit> = prepareRecoveryChartFit(
    input,
  );
  if (!prepared.success) return prepared;
  const system: ReturnType<typeof createRecoveryChartFitSystem> = createRecoveryChartFitSystem(
    input,
    prepared.value,
    retained,
  );
  if (!system.success) return system;
  return {
    success: true,
    value: { prepared: prepared.value, system: system.value },
  };
}

interface IAssembledFit {
  prepared: IAutoMovieRecoveryChartFitPrepare.IResult;
  system: IAutoMovieRecoveryChartFitSystem.IResult;
}
