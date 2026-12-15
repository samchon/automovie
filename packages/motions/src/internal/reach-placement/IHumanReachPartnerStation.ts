import type { IHumanArmObstacle } from "../arm-trajectory/kinematics/IHumanArmObstacle";
import type { IEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";

/** One placement in profile order for the audit and partitioned for planning. */
export interface IHumanReachPartnerStation {
  readonly obstacles: ReturnType<IHumanReachPartnerClearance["at"]>;
  readonly profile: readonly IHumanArmObstacle[];
  entering?: IEnteringFrame;
}
