import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { solveTouch } from "./solveTouch";
import { stepTogether } from "./stepTogether";

/** Greatest number of steps for all touches together. Most groups need two or three. */
const STEPS: number = 10;

/**
 * Find the pushes with which several touches reach their aims together.
 *
 * One touch is solved directly. Several are swept: one after the other, each against the
 * present pushes of the others. Such a sweep finds which touches push and which slide, but alone it
 * is slow where a heavy body stands on a light one. So each step first solves all touches as
 * they stand then, as one linear system, and sweeps behind that. Where this changes more than the step
 * before did, a plain sweep takes its place.
 *
 * @returns The pushes of the last step.
 * @reference Jean, The Non-Smooth Contact Dynamics Method, Computer Methods in Applied
 *   Mechanics and Engineering 177, 1999: one touch after the other.
 */
export function pushTogether(
  { inverse, speeds: begin, scales }: IImpactSystem,
  aims: readonly IImpactAim[],
): IImpactPush {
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
          own[i] -= inverse[(row + i) * size + row + k] * pushes[row + k];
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
          speeds[l] += inverse[l * size + k] * push;
    return { pushes, speeds };
  }

  let state: IImpactPush = {
    pushes: new Float64Array(size),
    speeds: begin.slice(),
  };
  let change: number = sweep(state);
  if (aims.length === 1) return state;
  for (let step: number = 0; step < STEPS && change > STILL; ++step) {
    const trial: IImpactPush = move(
      stepTogether(inverse, aims, state.pushes, state.speeds),
    );
    const after: number = sweep(trial);
    if (after < change) [state, change] = [trial, after];
    else change = sweep(state);
  }
  return state;
}
