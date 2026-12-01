import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectoryAllowancesReader } from "./HumanArmTrajectoryAllowancesReader";

/*
 * The pair readers.
 */
export type IHumanArmTrajectoryAllowancesReaders = Pick<HumanArmTrajectoryModel.IContext, HumanArmTrajectoryAllowancesReader>;
