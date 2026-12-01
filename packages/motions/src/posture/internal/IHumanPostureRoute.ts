import type { HumanLimbPair } from "./HumanLimbPair";
import type { solveHumanLimbFit } from "./solveHumanLimbFit";

/*
 * How a posture fit solves its limbs.
 */
export interface IHumanPostureRoute {
  /*
   * Whether the pose is one a base-free assembly just made, one clamped
   * record a rig bone, so the whole pose's admission has nothing to refuse
   * and is skipped; false when absent.
   */
  assembled?: boolean;

  /*
   * The limb fits' solver policy: the ordinary fit, or an owned continuous
   * curve's current hinged correction; ordinary when absent.
   */
  policy?: solveHumanLimbFit.Policy;

  /*
   * The paired arms' assessment (`HumanLimbPair.fitted`); its default when
   * absent.
   */
  assess?: HumanLimbPair.Assessment;
}
