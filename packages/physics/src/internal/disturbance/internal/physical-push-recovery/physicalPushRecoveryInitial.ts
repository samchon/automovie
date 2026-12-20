import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";

export function physicalPushRecoveryInitial(): PhysicalPushRecovery.IState {
  return {
    recovering: false,
    fall: false,
    safe: setGlitchFilter(false),
    large: false,
  };
}
