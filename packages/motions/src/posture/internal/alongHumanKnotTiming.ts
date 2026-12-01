import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { humanLastAtOrBelow } from "./humanLastAtOrBelow";

/*
 * The path parameter, its rate and its acceleration at a second of a timed
 * piece (toppra `ConstAccel::evalParams`): s_i + ṡ_i τ + u_i τ² / 2 on the
 * grid interval reached.
 * Parameter timed: The timed piece.
 * Parameter seconds: The instant from the piece's start, held within its span.
 * Returns: s, ṡ and s̈.
 */
export function alongHumanKnotTiming(
  timed: IHumanKnotTimingTimed,
  seconds: number,
): [number, number, number] {
  const t: number = Math.min(timed.duration, Math.max(0, seconds));
  const i: number = humanLastAtOrBelow(
    timed.times,
    t,
    timed.accelerations.length - 1,
  );
  const dt: number = t - timed.times[i]!;
  const u: number = timed.accelerations[i]!;
  const s: number = Math.min(
    timed.gridpoints[i + 1]!,
    timed.gridpoints[i]! + timed.velocities[i]! * dt + 0.5 * u * dt * dt,
  );
  return [s, Math.max(0, timed.velocities[i]! + u * dt), u];
}
