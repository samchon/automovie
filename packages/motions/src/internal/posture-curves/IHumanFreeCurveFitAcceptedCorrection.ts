import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";

export interface IHumanFreeCurveFitAcceptedCorrection {
  kind: "accepted";
  prepared: IHumanPosturePreparationPrepared;
  anchor: IHumanFreeCurveFitAnchor;
}
