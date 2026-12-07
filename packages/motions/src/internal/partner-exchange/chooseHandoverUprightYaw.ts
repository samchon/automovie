import { HANDOVER_UPRIGHT_HOLD } from "./HANDOVER_UPRIGHT_HOLD";
import { HANDOVER_UPRIGHT_TIE } from "./HANDOVER_UPRIGHT_TIE";
import { HANDOVER_UPRIGHT_TIME_STEP } from "./HANDOVER_UPRIGHT_TIME_STEP";
import { HANDOVER_UPRIGHT_YAWS } from "./HANDOVER_UPRIGHT_YAWS";
import { interpolateHandoverUprightYaw } from "./interpolateHandoverUprightYaw";

/**
 * Interpolate between sampled wrist turns, balancing prop tip against the
 * amount of turn since the previous sample.
 */
export function chooseHandoverUprightYaw(
  rankAt: (t: number) => (yaw: number) => number,
  start: number,
  end: number,
  ends: readonly [number, number | undefined],
): (t: number) => number {
  // A path that exactly fits the time step needs no extra sample for
  // floating-point rounding of the quotient.
  const count: number = Math.max(
    1,
    Math.ceil((end - start) / HANDOVER_UPRIGHT_TIME_STEP - 1e-9),
  );
  const times: number[] = [start];
  const turns: number[] = [ends[0]];
  for (let k: number = 1; k <= count; k++) {
    const time: number = start + ((end - start) * k) / count;
    times.push(time);
    if (k === count && ends[1] !== undefined) {
      turns.push(ends[1]);
      continue;
    }
    const rank: (yaw: number) => number = rankAt(time);
    const before: number = turns.at(-1)!;
    let best: number = before;
    let least: number = Infinity;
    for (const yaw of HANDOVER_UPRIGHT_YAWS) {
      // FCL's distanceRecurse_ skips a branch when its lower bound cannot
      // improve the best result. Here the tip is nonnegative, so the turn
      // penalty alone bounds this candidate before fitting the arm.
      const penalty: number = HANDOVER_UPRIGHT_HOLD * Math.abs(yaw - before);
      if (penalty >= least - HANDOVER_UPRIGHT_TIE) continue;
      const cost: number = rank(yaw) + penalty;
      if (cost < least - HANDOVER_UPRIGHT_TIE) {
        least = cost;
        best = yaw;
      }
    }
    turns.push(best);
  }
  return interpolateHandoverUprightYaw(start, times, turns);
}
