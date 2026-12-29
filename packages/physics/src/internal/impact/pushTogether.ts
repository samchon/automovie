import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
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
  allContacts?: readonly IImpactContact[],
): IImpactPush {
  const size: number = begin.length;
  // Map tangential rows (row+1, row+2) of each 3D contact triad to its normal base row.
  // Normal rows always keep their own scale (so grazing tangential speeds never mask
  // normal approach), while tangential rows use the contact's 3D velocity scale
  // max(normal, t1, t2) so zero-slip tangent rounding dust on symmetric impacts is not
  // divided by 0 / floating-point noise. Scalar rows (joint bounds) stay -1.
  const tangentTriadBase: Int32Array = new Int32Array(size).fill(-1);
  const registerTriad = ({ row, wide }: IImpactContact): void => {
    if (!wide || row + 2 >= size) return;
    tangentTriadBase[row + 1] = row;
    tangentTriadBase[row + 2] = row;
  };
  if (allContacts) {
    for (let i: number = 0; i < allContacts.length; ++i)
      registerTriad(allContacts[i]!);
  }
  for (let i: number = 0; i < aims.length; ++i)
    registerTriad(aims[i]!.contact);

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
          const term: number = Math.abs(gain * next[k]!);
          if (term > activeScales[l]!) activeScales[l] = term;
          const base: number = tangentTriadBase[l]!;
          const rowScale: number =
            base >= 0
              ? Math.max(
                  activeScales[base]!,
                  activeScales[base + 1]!,
                  activeScales[base + 2]!,
                )
              : activeScales[l]!;
          greatest = Math.max(greatest, Math.abs(gain * more) / rowScale);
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
  const lastTouchResidual: { max: number } = { max: 0 };
  let change: number = sweep(state, scales, lastTouchResidual);
  if (aims.length === 1) {
    if (residual && lastTouchResidual.max > residual.max)
      residual.max = lastTouchResidual.max;
    return state;
  }
  const trialScales: Float64Array = new Float64Array(size);
  const regScales: Float64Array = new Float64Array(size);
  let rejected: number = 0;
  let plainSweeps: number = 0;
  for (let step: number = 0; step < STEPS && change > STILL; ++step) {
    if (rejected < NEWTON_BACKOFF) {
      let trial: IImpactPush = move(
        stepTogether(inverse, aims, state.pushes, state.speeds),
      );
      trialScales.set(scales);
      const trialResidual: { max: number } = { max: 0 };
      let after: number = sweep(trial, trialScales, trialResidual);
      // When unregularized Newton is rejected or stalls linearly (e.g. opposing nullspace
      // tangential squeeze trapped on a friction-cone rim), try one total-impulse
      // minimum-norm regularized Newton step to clear the nullspace stress.
      if (after > STILL && after >= SLOW_NEWTON * change) {
        const regTrial: IImpactPush = move(
          stepTogether(inverse, aims, state.pushes, state.speeds, NULLSPACE_REGULARIZE),
        );
        regScales.set(scales);
        const regResidual: { max: number } = { max: 0 };
        const regAfter: number = sweep(regTrial, regScales, regResidual);
        if (regAfter < after) {
          trial = regTrial;
          after = regAfter;
          trialScales.set(regScales);
          trialResidual.max = regResidual.max;
        }
      }
      if (after < change) {
        scales.set(trialScales);
        lastTouchResidual.max = trialResidual.max;
        [state, change] = [trial, after];
        rejected = 0;
        plainSweeps = 0;
        continue;
      }
      ++rejected;
      plainSweeps = 0;
    }
    lastTouchResidual.max = 0;
    change = sweep(state, scales, lastTouchResidual);
    if (rejected >= NEWTON_BACKOFF && ++plainSweeps >= NEWTON_RETRY) {
      rejected = NEWTON_BACKOFF - 1;
      plainSweeps = 0;
    }
  }
  const finalResidual: number = Math.max(
    lastTouchResidual.max,
    change > STILL ? change : 0,
  );
  if (residual && finalResidual > residual.max)
    residual.max = finalResidual;
  return state;
}

/**
 * Dimensionless hybrid active-set / Gauss-Seidel iteration cap (`32`, Jean,
 * CMAME 177, 1999). Most contact groups converge in 2–3 Newton steps; when
 * Newton trials are rejected by redundant or active-set kinks, backing off to
 * plain Gauss-Seidel sweeps avoids repeated wasted `O(n^3)` trials while
 * allowing well-conditioned contracting systems (`rho <= 0.5`) to reach
 * `STILL = 2^-30` (`0.5^31 < 2^-30`). Ill-conditioned or non-contracting
 * systems still exhaust `STEPS` and record the remaining change in `residual`
 * so `resolveImpact` emits an `"undecided"` finding. Invariant under unit rescaling.
 */
const STEPS: number = 32;

/** Consecutive rejected Newton trials before backing off to plain Gauss-Seidel sweeps. */
const NEWTON_BACKOFF: number = 2;

/** Plain Gauss-Seidel sweeps between periodic Newton retries after backoff. */
const NEWTON_RETRY: number = 8;

/** Contraction ratio above which an unregularized Newton step tries minimum-norm nullspace regularization. */
const SLOW_NEWTON: number = 0.25;

/** Dimensionless diagonal Tikhonov weight for minimum-norm total-impulse nullspace clearing. */
const NULLSPACE_REGULARIZE: number = 1e-8;
