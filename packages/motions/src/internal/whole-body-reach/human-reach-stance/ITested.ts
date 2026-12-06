import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";

/** A tested stance with the law's result at that stance. */
export interface ITested<Result> {
  stance: IPickUpPostureStance;
  result: Result;
}
