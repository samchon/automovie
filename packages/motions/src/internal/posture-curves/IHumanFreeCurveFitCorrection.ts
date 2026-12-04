import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";

/*
 * Only a validated correction carries a current preparation and numerical
 * anchor.
 */
export type IHumanFreeCurveFitCorrection =
  | IAcceptedCorrection
  | IRefineCorrection
  | IUnusableCorrection;

interface IRefineCorrection {
  kind: "refine";
}

interface IUnusableCorrection {
  kind: "unusable";
}

interface IAcceptedCorrection {
  kind: "accepted";
  prepared: IHumanPosturePreparationPrepared;
  anchor: IHumanFreeCurveFitAnchor;
}
