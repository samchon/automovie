import { fail as prepareStepLocomotionTurnFail } from "./fail";

/** Place a continuing gait at the cut itself, with no hold in front of it. */
export function admitStepMovingOpening(opening: number): void {
  if (opening !== 0)
    prepareStepLocomotionTurnFail("start", opening, "a moving gait cannot wait at its displayed cut pose");
}
