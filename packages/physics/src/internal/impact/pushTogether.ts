import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactResidual } from "./IImpactResidual";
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
  residual?: IImpactResidual,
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

  /**
   * Measure the greatest normalized Alart-Curnier complementarity mismatch (and
   * squared L2 merit when requested) at a candidate state without mutating it.
   *
   * Evaluates the single-valued normal and Coulomb-disk projection whose
   * semismooth Jacobian `stepTogether` solves, avoiding both the limit-cycle
   * instability of undamped sweeps on Newton trials and the multi-valued branch
   * jumps of single-contact `solveTouch` when normal-tangent coupling admits
   * both a sticking and a sliding single-contact root.
   */
  function residualOf(
    { pushes, speeds }: IImpactPush,
    activeScales: Float64Array,
    meritOut?: { sumSq: number },
    worstRowOut?: { row: number },
  ): number {
    let greatest: number = 0;
    let sumSq: number = 0;
    if (worstRowOut) worstRowOut.row = -1;
    for (const { contact, aim, fixed } of aims) {
      const { row, wide, friction, normal, values } = contact;
      const count: number = wide ? 3 : 1;
      const reached: number = fixed ?? pushes[row]! - (speeds[row]! - aim) / normal;
      const nextN: number = fixed !== null ? fixed : Math.max(0, reached);
      let nextT1: number = 0;
      let nextT2: number = 0;
      if (wide && friction > 0 && nextN > 0) {
        const weight: number = values[0] > 0 ? values[0] : normal;
        const w1: number = pushes[row + 1]! - speeds[row + 1]! / weight;
        const w2: number = pushes[row + 2]! - speeds[row + 2]! / weight;
        const len: number = AutoMovieGeometryMath.hypot(w1, w2);
        const radius: number = friction * nextN;
        if (len <= radius) {
          nextT1 = w1;
          nextT2 = w2;
        } else {
          const scale: number = radius / len;
          nextT1 = w1 * scale;
          nextT2 = w2 * scale;
        }
      }
      const next: readonly [number, number, number] = [nextN, nextT1, nextT2];
      for (let k: number = 0; k < count; ++k) {
        const more: number = next[k]! - pushes[row + k]!;
        if (more === 0) continue;
        // Fail closed when any candidate impulse or residual overflows or becomes NaN.
        if (more > -Infinity && more < Infinity) {
          // Finite difference; measure normalized cross-row velocity impact below.
        } else {
          if (meritOut) meritOut.sumSq = Infinity;
          if (worstRowOut) worstRowOut.row = row;
          return Infinity;
        }
        let rowMax: number = 0;
        for (let l: number = 0; l < size; ++l) {
          const gain: number = inverse[l * size + row + k]!;
          if (gain === 0) continue;
          const term: number = Math.max(
            Math.abs(gain * next[k]!),
            Math.abs(gain * pushes[row + k]!),
          );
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
          const ratio: number = Math.abs(gain * more) / rowScale;
          if (ratio >= 0 && ratio < Infinity) {
            if (ratio > rowMax) rowMax = ratio;
          } else {
            if (meritOut) meritOut.sumSq = Infinity;
            if (worstRowOut) worstRowOut.row = row;
            return Infinity;
          }
        }
        if (rowMax > greatest) {
          greatest = rowMax;
          if (worstRowOut) worstRowOut.row = row;
        }
        sumSq += rowMax * rowMax;
      }
    }
    if (meritOut) meritOut.sumSq = sumSq;
    return greatest;
  }

  /** Sweep once over all touches in place, and return the greatest unrelaxed share that changed. */
  function sweep(
    { pushes, speeds }: IImpactPush,
    activeScales: Float64Array,
    activeResidual?: { max: number },
    relax: number = 1,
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
        const full: number = next[k]! - pushes[row + k]!;
        if (full === 0) continue;
        const more: number = relax * full;
        pushes[row + k] += more;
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
          greatest = Math.max(greatest, Math.abs(gain * full) / rowScale);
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
    const worstRow: { row: number } = { row: aims[0]!.contact.row };
    const preProjection: number = residualOf(state, scales);
    if (projectCone(aims, state.pushes)) state = move(state.pushes);
    const postProjection: number = residualOf(state, scales, undefined, worstRow);
    const singleResidual: number = Math.max(lastTouchResidual.max, postProjection);
    if (
      residual &&
      singleResidual > STILL &&
      (singleResidual > residual.max || singleResidual === Infinity)
    ) {
      residual.max = singleResidual;
      residual.source =
        lastTouchResidual.max > postProjection ? "touch-bracket" : "post-projection";
      residual.row = worstRow.row >= 0 ? worstRow.row : aims[0]!.contact.row;
      residual.preProjection = preProjection;
      residual.postProjection = postProjection;
      residual.touchBracket = lastTouchResidual.max;
    }
    return state;
  }
  const trialScales: Float64Array = new Float64Array(size);
  const regScales: Float64Array = new Float64Array(size);
  const curMerit: { sumSq: number } = { sumSq: 0 };
  if (change > STILL)
    change = residualOf(state, scales, curMerit);
  let bestMerit: number = curMerit.sumSq;
  let rejected: number = 0;
  let plainSweeps: number = 0;
  let triedEscape: boolean = false;
  for (let step: number = 0; step < STEPS && change > STILL; ++step) {
    // On strongly coupled grazing contacts above the Painleve critical friction,
    // monotone merit descent can stall in a spurious low-impulse valley while the
    // true physical root lies across an active-set hill. Run one bounded
    // under-relaxed Gauss-Seidel climb from zero pushes, periodically launching
    // an Alart-Curnier Newton polish (first step regularized to clear redundant
    // tangential nullspace squeeze), adopting the result only if it reaches STILL.
    if (!triedEscape && (rejected >= NEWTON_BACKOFF || step >= ESCAPE_AT)) {
      triedEscape = true;
      const esc: IImpactPush = {
        pushes: new Float64Array(size),
        speeds: begin.slice(),
      };
      const escScales: Float64Array = scales.slice();
      const escMerit: { sumSq: number } = { sumSq: 0 };
      for (let sw: number = 1; sw <= ESCAPE_SWEEPS; ++sw) {
        sweep(esc, escScales, undefined, ESCAPE_RELAX);
        if (sw % ESCAPE_PROBE_EVERY !== 0) continue;
        let cand: IImpactPush = {
          pushes: esc.pushes.slice(),
          speeds: esc.speeds.slice(),
        };
        trialScales.set(escScales);
        let candAfter: number = residualOf(cand, trialScales, escMerit);
        for (let nk: number = 0; nk < ESCAPE_NEWTON_STEPS && candAfter > STILL; ++nk) {
          const reg: number = nk === 0 ? NULLSPACE_REGULARIZE : 0;
          cand = move(stepTogether(inverse, aims, cand.pushes, cand.speeds, reg));
          trialScales.set(escScales);
          candAfter = residualOf(cand, trialScales, escMerit);
        }
        if (candAfter <= STILL) {
          scales.set(trialScales);
          lastTouchResidual.max = 0;
          [state, change] = [cand, candAfter];
          curMerit.sumSq = escMerit.sumSq;
          bestMerit = escMerit.sumSq;
          break;
        }
      }
      if (change <= STILL) break;
    }
    if (rejected < NEWTON_BACKOFF) {
      const rawNext: Float64Array = stepTogether(inverse, aims, state.pushes, state.speeds);
      let trial: IImpactPush = move(rawNext.slice());
      trialScales.set(scales);
      const trialMerit: { sumSq: number } = { sumSq: 0 };
      let after: number = residualOf(trial, trialScales, trialMerit);
      // When full unregularized Newton fails to contract the L2 natural merit (e.g.
      // nullspace rim trap or strongly coupled multi-foot sliding kink), try
      // minimum-norm regularized Newton and damped Newton backtracking line search.
      if (after > STILL && trialMerit.sumSq >= SLOW_NEWTON * curMerit.sumSq) {
        const regNext: Float64Array = stepTogether(
          inverse,
          aims,
          state.pushes,
          state.speeds,
          NULLSPACE_REGULARIZE,
        );
        const candidates: Float64Array[] = [regNext];
        for (const alpha of DAMP_STEPS) {
          const damped: Float64Array = new Float64Array(size);
          for (let k: number = 0; k < size; ++k)
            damped[k] = state.pushes[k]! + alpha * (rawNext[k]! - state.pushes[k]!);
          candidates.push(damped);
        }
        for (let c: number = 0; c < candidates.length; ++c) {
          const candTrial: IImpactPush = move(candidates[c]!);
          regScales.set(scales);
          const candMerit: { sumSq: number } = { sumSq: 0 };
          const candAfter: number = residualOf(candTrial, regScales, candMerit);
          if (candMerit.sumSq < trialMerit.sumSq) {
            trial = candTrial;
            after = candAfter;
            trialMerit.sumSq = candMerit.sumSq;
            trialScales.set(regScales);
          }
        }
      }
      if (trialMerit.sumSq < curMerit.sumSq || after <= STILL) {
        scales.set(trialScales);
        lastTouchResidual.max = 0;
        [state, change] = [trial, after];
        curMerit.sumSq = trialMerit.sumSq;
        if (trialMerit.sumSq < bestMerit) {
          bestMerit = trialMerit.sumSq;
          rejected = 0;
        } else {
          ++rejected;
        }
        plainSweeps = 0;
        continue;
      }
      ++rejected;
      plainSweeps = 0;
    }
    lastTouchResidual.max = 0;
    // Under-relax fallback sweeps after a rejected Newton step so strongly coupled
    // tall-body friction pairs contract instead of entering a GS limit cycle, while
    // evaluating the strict unrelaxed Alart-Curnier mismatch and L2 merit.
    sweep(state, scales, lastTouchResidual, rejected > 0 ? FALLBACK_RELAX : 1);
    change = residualOf(state, scales, curMerit);
    if (curMerit.sumSq < bestMerit) bestMerit = curMerit.sumSq;
    if (rejected >= NEWTON_BACKOFF && ++plainSweeps >= NEWTON_RETRY) {
      rejected = NEWTON_BACKOFF - 1;
      plainSweeps = 0;
    }
  }
  const preProjection: number = change;
  projectCone(aims, state.pushes);
  // Always rebuild final speeds cleanly from begin + inverse * acceptedPushes and measure
  // the actual normalized post-cone complementarity mismatch on the returned state.
  state = move(state.pushes);
  const worstRow: { row: number } = { row: -1 };
  const postProjection: number = residualOf(state, scales, undefined, worstRow);
  const finalResidual: number = postProjection <= STILL ? 0 : postProjection;
  if (residual && (finalResidual > residual.max || finalResidual === Infinity)) {
    residual.max = finalResidual;
    residual.source = "post-projection";
    residual.row = worstRow.row;
    residual.preProjection = preProjection;
    residual.postProjection = postProjection;
    residual.touchBracket = lastTouchResidual.max;
  }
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

/** Dimensionless backtracking step fractions tried when full Newton stalls across an active-set kink. */
const DAMP_STEPS: readonly number[] = [0.5, 0.25, 0.125];

/** Dimensionless under-relaxation factor for fallback Gauss-Seidel sweeps after a rejected Newton step. */
const FALLBACK_RELAX: number = 0.25;

/** Outer step index after which persistent non-convergence triggers one bounded Gauss-Seidel climb escape. */
const ESCAPE_AT: number = 6;

/** Under-relaxation factor for the Gauss-Seidel climb across Painleve active-set hills. */
const ESCAPE_RELAX: number = 0.5;

/** Total Gauss-Seidel climb sweeps permitted during a stall escape. */
const ESCAPE_SWEEPS: number = 24;

/** Interval of climb sweeps between Alart-Curnier Newton polish probes. */
const ESCAPE_PROBE_EVERY: number = 8;

/** Maximum Alart-Curnier Newton polish steps per climb probe. */
const ESCAPE_NEWTON_STEPS: number = 8;

/** Project candidate impulses onto the non-tensile normal and Coulomb friction cones in place. */
function projectCone(
  aims: readonly IImpactAim[],
  pushes: Float64Array,
): boolean {
  let changed: boolean = false;
  for (let i: number = 0; i < aims.length; ++i) {
    const { contact: { row, wide, friction }, fixed } = aims[i]!;
    const normalPush: number =
      fixed !== null ? fixed : Math.max(0, pushes[row]!);
    if (normalPush !== pushes[row]!) {
      pushes[row] = normalPush;
      changed = true;
    }
    if (!wide || friction <= 0) continue;
    const tx: number = pushes[row + 1]!;
    const ty: number = pushes[row + 2]!;
    const radius: number = friction * Math.max(0, normalPush);
    if (radius <= 0) {
      if (tx !== 0 || ty !== 0) {
        pushes[row + 1] = 0;
        pushes[row + 2] = 0;
        changed = true;
      }
      continue;
    }
    const norm: number = AutoMovieGeometryMath.hypot(tx, ty);
    if (norm > radius) {
      const scale: number = radius / norm;
      pushes[row + 1] = tx * scale;
      pushes[row + 2] = ty * scale;
      changed = true;
    }
  }
  return changed;
}
