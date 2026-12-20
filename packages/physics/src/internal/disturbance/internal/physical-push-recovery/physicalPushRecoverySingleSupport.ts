import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";
import { PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD } from "./PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD";

export function physicalPushRecoverySingleSupport(
  input: PhysicalPushRecovery.ISingleSupportInput,
): PhysicalPushRecovery.IState {
  return {
    ...input.state,
    large:
      Math.hypot(
        input.desired.x - input.capture.x,
        input.desired.y - input.capture.y,
      ) > PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD,
  };
}
