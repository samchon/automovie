import { AutoMovieEngineGravity } from "@automovie/engine";

import { TRAMPOLINE_BOUNCE_K1 } from "./TRAMPOLINE_BOUNCE_K1";
import { TRAMPOLINE_BOUNCE_K3 } from "./TRAMPOLINE_BOUNCE_K3";

/**
 * The bed's deflection that takes a fall: the root of the energy balance.
 * Parameter mass: The jumper's mass, kilograms.
 * Parameter fall: The height fallen from above the bed, metres.
 * Returns: Metres.
 */
export function trampolineBounceDeflection(mass: number, fall: number): number {
  const g: number = AutoMovieEngineGravity.STANDARD;
  let x: number = Math.sqrt((2 * mass * g * Math.max(fall, 0.01)) / TRAMPOLINE_BOUNCE_K1);
  for (let i: number = 0; i < 40; i++) {
    const f: number =
      (TRAMPOLINE_BOUNCE_K1 * x * x) / 2 + (TRAMPOLINE_BOUNCE_K3 * x ** 4) / 4 - mass * g * (fall + x);
    const d: number = TRAMPOLINE_BOUNCE_K1 * x + TRAMPOLINE_BOUNCE_K3 * x ** 3 - mass * g;
    const next: number = x - f / d;
    if (Math.abs(next - x) < 1e-9) return next;
    x = next;
  }
  return x;
}
