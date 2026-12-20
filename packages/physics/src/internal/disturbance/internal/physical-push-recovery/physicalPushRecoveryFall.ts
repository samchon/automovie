import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";

export function physicalPushRecoveryFall(
  state: Readonly<PhysicalPushRecovery.IState>,
): PhysicalPushRecovery.IState {
  return { ...state, fall: true };
}
