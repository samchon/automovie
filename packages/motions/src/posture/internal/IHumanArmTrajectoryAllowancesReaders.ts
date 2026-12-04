import type { HumanArmTrajectoryAllowancesReader } from "../../internal/arm-trajectory/solver/HumanArmTrajectoryAllowancesReader";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";

/*
 * The pair readers.
 */
export type IHumanArmTrajectoryAllowancesReaders = Pick<HumanArmTrajectoryModel.IContext, HumanArmTrajectoryAllowancesReader>;
