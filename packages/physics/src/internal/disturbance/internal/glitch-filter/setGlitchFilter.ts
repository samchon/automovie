import type { PhysicalGlitchFilter } from "../../physics/dynamics/PhysicalGlitchFilter";

/** Set a glitch filter to a value with its count cleared (reference l.65-75). */
export function setGlitchFilter(
  value: boolean,
): PhysicalGlitchFilter.IState {
  return { value, count: 0 };
}
