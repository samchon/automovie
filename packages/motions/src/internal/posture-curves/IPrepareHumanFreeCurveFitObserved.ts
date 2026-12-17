import type { IHumanFreeCurveFitObserved } from "./IHumanFreeCurveFitObserved";
import { prepareHumanPosturePreparationSource } from "./prepareHumanPosturePreparationSource";

/**
 * Some legs' bound demand, and the prepared postures' observation of it.
 */
export interface IPrepareHumanFreeCurveFitObserved extends IHumanFreeCurveFitObserved {
  source: ReturnType<typeof prepareHumanPosturePreparationSource>;
}
