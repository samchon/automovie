import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { solveTouch } from "./solveTouch";
import { stepTogether } from "./stepTogether";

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
  residual?: { max: number },
  initial?: IImpactPush,
): IImpactPush {
  const size: number = begin.length;

  /** Sweep once over all touches in place, and return the greatest share that changed. */
  function sweep(
    { pushes, speeds }: IImpactPush,
    activeScales: Float64Array,
    activeResidual?: { max: number },
  ): number {
    let greatest: number = 0;
    for (const { contact, aim, fixed } of aims) {
      const { row, wide } = contact;
      const count: number = wide ? 3 : 1;
      const own: [number, number, number] = [0, 0, 0];
      for (let i: number = 0; i < count; ++i) {
        own[i] = speeds[row + i]!;
        for (let k: number = 0; k < count; ++k)
          own[i] -= inverse[(row + i) * size + row + k]! * pushes[row + k]!;
      }
      const next: [number, number, number] = solveTouch(
        contact,
        own,
        aim,
        fixed,
        activeResidual,
      );
      for (let k: number = 0; k < count; ++k) {
        const more: number = next[k]! - pushes[row + k]!;
        if (more === 0) continue;
        pushes[row + k] = next[k]!;
        for (let l: number = 0; l < size; ++l) {
          const gain: number = inverse[l * size + row + k]!;
          if (gain === 0) continue;
          speeds[l] += gain * more;
          activeScales[l] = Math.max(activeScales[l]!, Math.abs(gain * next[k]!));
          greatest = Math.max(greatest, Math.abs(gain * more) / activeScales[l]!);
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
          speeds[l] += inverse[l * size + k]! * push;
    return { pushes, speeds };
  }

  let state: IImpactPush = initial
    ? { pushes: initial.pushes.slice(), speeds: initial.speeds.slice() }
    : { pushes: new Float64Array(size), speeds: begin.slice() };
  let change: number = sweep(state, scales, residual);
  if (aims.length === 1) return state;
  const trialScales: Float64Array = new Float64Array(size);
  const dampedPushes: Float64Array = new Float64Array(size);
  for (let step: number = 0; step < STEPS && change > STILL; ++step) {
    const newtonPushes: Float64Array = stepTogether(
      inverse,
      aims,
      state.pushes,
      state.speeds,
    );
    let accepted: boolean = false;
    // Try full Newton step first, then damp (`alpha = 0.5, 0.25`) when crossing an active-set kink
    // so coupled multi-contact systems still converge rapidly without polluting shared scales.
    for (const alpha of [1, 0.5, 0.25] as const) {
      let candidatePushes: Float64Array;
      if (alpha === 1) {
        candidatePushes = newtonPushes;
      } else {
        for (let k: number = 0; k < size; ++k)
          dampedPushes[k] = state.pushes[k]! + alpha * (newtonPushes[k]! - state.pushes[k]!);
        candidatePushes = dampedPushes.slice();
      }
      const trial: IImpactPush = move(candidatePushes);
      trialScales.set(scales);
      const trialResidual: { max: number } = { max: 0 };
      const after: number = sweep(trial, trialScales, trialResidual);
      if (after < change) {
        scales.set(trialScales);
        if (residual && trialResidual.max > residual.max)
          residual.max = trialResidual.max;
        [state, change] = [trial, after];
        accepted = true;
        break;
      }
    }
    if (!accepted) {
      change = sweep(state, scales, residual);
    }
  }
  if (change > STILL && residual && change > residual.max)
    residual.max = change;
  return state;
}

/**
 * Dimensionless hybrid active-set / Gauss-Seidel iteration cap (`10`, Jean,
 * CMAME 177, 1999). Most contact groups converge in 2–3 sweeps; when exhausted
 * while relative change still exceeds `STILL`, returns the last iterate and
 * records the remaining relative change in `residual` so `resolveImpact` emits
 * an `"undecided"` finding. Invariant under unit rescaling.
 */
const STEPS: number = 10;
