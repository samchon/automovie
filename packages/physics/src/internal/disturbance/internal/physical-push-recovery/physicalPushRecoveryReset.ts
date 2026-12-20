import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";

export function physicalPushRecoveryReset(
  state: Readonly<PhysicalPushRecovery.IState>,
): PhysicalPushRecovery.IState {
  return { ...state, recovering: false, fall: false };
}
