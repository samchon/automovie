import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { solveTouch } from "./solveTouch";
import { stepTogether } from "./stepTogether";

/** Share of the terms of a speed below which a sweep has changed nothing. */
const SETTLED: number = 1 / 17_179_869_184;

/**
 * Find the pushes with which several touches reach their aims together.
 *
 * One touch is solved directly. Several are swept: one after the other, each against the
 * present pushes of the others, until a sweep over all changes no speed. Such sweeps find
 * which touches push and which slide, and are slow at the numbers where a heavy body
 * stands on a light one. So Newton steps for all together are tried from there. They
 * count only where the sweep after one of them changes less than the last one before
 * them did. Else sweeping goes on, twice as long each time, before they are tried again.
 * The answer is always one that a sweep has confirmed.
 *
 * @param sweeps Greatest number of sweeps.
 * @returns The pushes, or `null` when the last sweep still changed a speed.
 * @reference Jean, The Non-Smooth Contact Dynamics Method, Computer Methods in Applied
 *   Mechanics and Engineering 177, 1999: one touch after the other.
 */
export function pushTogether(
  { inverse, speeds: begin, scales }: IImpactSystem,
  aims: readonly IImpactAim[],
  sweeps: number,
): IImpactPush | null {
  const size: number = begin.length;

  /** Sweep once over all touches in place, and return the greatest share that changed. */
  function sweep({ pushes, speeds }: IImpactPush): number {
    let greatest: number = 0;
    for (const { contact, aim, fixed } of aims) {
      const { row, wide } = contact;
      const count: number = wide ? 3 : 1;
      const own: [number, number, number] = [0, 0, 0];
      for (let i: number = 0; i < count; ++i) {
        own[i] = speeds[row + i];
        for (let k: number = 0; k < count; ++k)
          own[i] -= inverse[(row +
          i) * size +
          row +
          k] * pushes[row +
          k];
      }
      const next: [number, number, number] = solveTouch(
        contact,
        own,
        aim,
        fixed,
      );
      for (let k: number = 0; k < count; ++k) {
        const more: number = next[k] - pushes[row + k];
        if (more === 0) continue;
        pushes[row + k] = next[k];
        for (let l: number = 0; l < size; ++l) {
          const gain: number = inverse[l * size + row + k];
          if (gain === 0) continue;
          speeds[l] += gain * more;
          scales[l] = Math.max(scales[l], Math.abs(gain * next[k]));
          greatest = Math.max(greatest, Math.abs(gain * more) / scales[l]);
        }
      }
    }
    return greatest;
  }

  function move(pushes: Float64Array): IImpactPush {
    const speeds: Float64Array = begin.slice();
    for (const [k, push] of pushes.entries())
      if (push !== 0)
        for (let l: number = 0; l < size; ++l)
        speeds[l] += inverse[l * size +
        k] * push;
    return { pushes, speeds };
  }

  let state: IImpactPush = {
    pushes: new Float64Array(size),
    speeds: begin.slice(),
  };
  let change: number = sweep(state);
  if (aims.length === 1) return state;
  let wait: number = 1;
  for (let count: number = 1; count < sweeps; ) {
    if (change <= SETTLED) return state;
    let trial: IImpactPush = state;
    let after: number = change;
    for (
      let step: number = 0;
      step < STEPS && !(after <
      change);
      ++step, ++count
    ) {
      trial = move(stepTogether(inverse, aims, trial.pushes, trial.speeds));
      after = sweep(trial);
    }
    if (after < change) {
      state = trial;
      change = after;
      wait = 1;
      continue;
    }
    for (let one: number = 0; one < wait && change > SETTLED; ++one, ++count)
      change = sweep(state);
    wait *= 2;
  }
  return null;
}

/** Newton steps in one trial. The first ones may lead away while touches change. */
const STEPS: number = 8;
