import { type IWalkStepsPlanResult } from "../../walk-step-schedule/IWalkStepsPlanResult";
import { type IWalkTempoClock } from "../IWalkTempoClock";

export interface IWalkClockStepsResult {
  plan: IWalkStepsPlanResult;
  clock?: IWalkTempoClock | null;
}
