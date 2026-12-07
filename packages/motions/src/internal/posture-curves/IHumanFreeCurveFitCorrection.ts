import type { IHumanFreeCurveFitAcceptedCorrection as IAcceptedCorrection } from "./IHumanFreeCurveFitAcceptedCorrection";
import type { IHumanFreeCurveFitRefineCorrection as IRefineCorrection } from "./IHumanFreeCurveFitRefineCorrection";
import type { IHumanFreeCurveFitUnusableCorrection as IUnusableCorrection } from "./IHumanFreeCurveFitUnusableCorrection";

/**
 * Only a validated correction carries a current preparation and numerical
 * anchor.
 */
export type IHumanFreeCurveFitCorrection =
  | IAcceptedCorrection
  | IRefineCorrection
  | IUnusableCorrection;
