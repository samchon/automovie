import type { IHeadRestAimAngles } from "./IHeadRestAimAngles";

/** The initial fit and its distance from the contact point, metres. */
export interface IHeadRestAimSolution extends IHeadRestAimAngles {
  miss: number;
}
