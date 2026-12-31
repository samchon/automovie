import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IImpactAim } from "./IImpactAim";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactResidual } from "./IImpactResidual";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { holdOneTouch } from "./holdOneTouch";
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
        const delta: number = next[k]! - pushes[row + k]!;
        // A large opposing load can round away an entire closing correction.
        const more: number = delta === 0 && k === 0 && fixed === null && reached > 0 &&
          Math.abs(speeds[row]! - aim) > STILL * activeScales[row]!
          ? (aim - speeds[row]!) / normal
          : delta;
        if (more === 0) continue;
        // A candidate impulse or residual that overflows is never accepted.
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
          // Judge a trial against the velocity change it achieves. Opposed
          // impulses can grow together without changing the velocity at all.
          const term: number = Math.abs(speeds[l]! - begin[l]!);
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
    simultaneous: boolean = false,
    reverse: boolean = false,
  ): number {
    let greatest: number = 0;
    for (let at: number = 0; at < aims.length; ++at) {
      const { contact, aim, fixed } = aims[reverse ? aims.length - 1 - at : at]!;
      const { row, wide } = contact;
      if (!wide && fixed === null && pushes[row]! >= 0 &&
        pushes[row]! - (speeds[row]! - aim) / contact.normal === pushes[row]!)
        continue;
      const count: number = wide ? 3 : 1;
      const own: [number, number, number] = [0, 0, 0];
      for (let i: number = 0; i < count; ++i) {
        own[i] = simultaneous ? begin[row + i]! : speeds[row + i]!;
        if (!simultaneous)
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
          const term: number = Math.abs(speeds[l]! - begin[l]!);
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

  function move(pushes: Float64Array, speeds: Float64Array): IImpactPush {
    // Combine the impulses before adding the incoming speed. A balanced
    // warm load can exceed the incoming speed by more than 53 bits.
    speeds.fill(0);
    for (const [k, push] of pushes.entries())
      if (push !== 0)
        for (let l: number = 0; l < size; ++l)
          speeds[l] += inverse[l * size + k]! * push;
    for (let l: number = 0; l < size; ++l) speeds[l] += begin[l]!;
    return { pushes, speeds };
  }

  let state: IImpactPush = initial
    ? { pushes: initial.pushes.slice(), speeds: initial.speeds.slice() }
    : { pushes: new Float64Array(size), speeds: begin.slice() };
  const lastTouchResidual: { max: number } = { max: 0 };
  // A simultaneous first estimate gives equivalent friction disks the
  // same incoming velocities. Later sweeps use the current coupled state.
  const simultaneous: boolean = !initial && aims.length > 1 &&
    aims.some(({ contact }) => contact.wide && contact.friction > 0);
  let change: number = sweep(state, scales, lastTouchResidual, 1, simultaneous);
  if (aims.length === 1) {
    const worstRow: { row: number } = { row: aims[0]!.contact.row };
    const preProjection: number = residualOf(state, scales);
    if (projectCone(aims, state.pushes)) state = move(state.pushes, state.speeds);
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
  const work: Parameters<typeof stepTogether>[6] = {};
  const trialScales: Float64Array = new Float64Array(size);
  const regScales: Float64Array = new Float64Array(size);
  const curMerit: { sumSq: number } = { sumSq: 0 };
  if (change > STILL) change = residualOf(state, scales, curMerit);
  // Trial buffers never become the accepted state. Preserve the raw Newton
  // direction while testing shorter steps and copy only an improving candidate.
  let raw: Float64Array | undefined;
  let trialSpeeds: Float64Array | undefined;
  let regularized: Float64Array | undefined;
  let proximalTrial: Float64Array | undefined;
  let damped: Float64Array | undefined;
  let candidateSpeeds: Float64Array | undefined;
  let bestTrial: IImpactPush | undefined;
  let bestMerit: number = curMerit.sumSq;
  let rejected: number = 0;
  let plainSweeps: number = 0;
  let triedEscape: boolean = false;
  for (let step: number = 0; step < STEPS; ++step) {
    if (change <= STILL) {
      // Several small updates can still move the same row beyond tolerance.
      // Spend the remaining steps on the projected impulses actually returned.
      projectCone(aims, state.pushes);
      state = move(state.pushes, state.speeds);
      change = residualOf(state, scales, curMerit);
      if (change <= STILL) return state;
      bestMerit = curMerit.sumSq;
    }
    // On strongly coupled grazing contacts above the Painleve critical friction,
    // monotone merit descent can stall in a spurious low-impulse valley while the
    // true physical root lies across an active-set hill. Run one bounded
    // under-relaxed Gauss-Seidel climb from zero pushes, periodically launching
    // an Alart-Curnier Newton polish (first step regularized to clear redundant
    // tangential nullspace squeeze), adopting the result only if it reaches STILL.
    if (!triedEscape && (rejected >= NEWTON_BACKOFF || step >= ESCAPE_AT)) {
      triedEscape = true;
      // Opposing tangential impulses can move almost freely between two supports while both
      // look stuck. Eliminate each sticking block in turn to reach the sliding branch directly.
      if (aims.length === 2 && aims.every(({ contact, fixed }) => contact.wide && contact.friction > 0 && fixed === null)) {
        for (const index of [0, 1]) {
          const pushes = holdOneTouch(inverse, begin, aims[index]!, aims[1 - index]!);
          if (!pushes) continue;
          projectCone(aims, pushes);
          const candidate = move(pushes, trialSpeeds ??= new Float64Array(size));
          trialScales.set(scales);
          if (residualOf(candidate, trialScales) <= STILL) {
            scales.set(trialScales);
            return candidate;
          }
        }
      }
      const esc: IImpactPush = {
        pushes: new Float64Array(size),
        speeds: begin.slice(),
      };
      const probe = { pushes: new Float64Array(size), speeds: new Float64Array(size) };
      const escScales: Float64Array = scales.slice();
      const escMerit: { sumSq: number } = { sumSq: 0 };
      for (let sw: number = 1; sw <= ESCAPE_SWEEPS; ++sw) {
        // Continue in reverse to give the other supports priority without
        // losing the load accumulated by the first sweeps.
        sweep(esc, escScales, undefined, ESCAPE_RELAX, false, sw > ESCAPE_PROBE_EVERY);
        if (sw % ESCAPE_PROBE_EVERY !== 0) continue;
        probe.pushes.set(esc.pushes);
        probe.speeds.set(esc.speeds);
        let cand: IImpactPush = probe;
        trialScales.set(escScales);
        let candAfter: number = residualOf(cand, trialScales, escMerit);
        for (let nk: number = 0; nk < ESCAPE_NEWTON_STEPS && candAfter > STILL; ++nk) {
          const reg: number = nk === 0 ? NULLSPACE_REGULARIZE : 0;
          const lagged: boolean = sw === 2 * ESCAPE_PROBE_EVERY;
          stepTogether(inverse, aims, cand.pushes, cand.speeds, reg, null, work, cand.pushes, lagged);
          cand = move(cand.pushes, cand.speeds);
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
      if (change <= STILL) continue;
      // On rank-deficient multi-contact systems (such as 3+ coplanar feet with
      // slight non-rigid link velocity mismatch), unregularized Newton freezes
      // zero pivots in the nullspace while unclamped proximal Newton overshoots
      // the friction cones. Shoot along the proximal nullspace ray to the first
      // normal/cone boundary crossing (Nocedal & Wright active-set blocking step),
      // then polish with unregularized Newton, adopting only if STILL is reached.
      // Start from the already manifold-polished `probe` left by the GS+Newton climb
      // (projected onto the cones) so the proximal nullspace ray leaves the manifold
      // straight toward the first active-set cone/normal boundary.
      regularized ??= new Float64Array(size);
      proximalTrial ??= new Float64Array(size);
      const rayPushes: Float64Array = regularized;
      const rayProx: Float64Array = proximalTrial;
      const rayCand: IImpactPush = probe;
      projectCone(aims, rayCand.pushes);
      move(rayCand.pushes, rayCand.speeds);
      for (let b: number = 0; b < ESCAPE_BOUNDARY_STEPS; ++b) {
        stepTogether(
          inverse,
          aims,
          rayCand.pushes,
          rayCand.speeds,
          NULLSPACE_REGULARIZE,
          rayProx,
          work,
          rayPushes,
        );
        const alpha: number = findConeBoundaryStep(aims, rayCand.pushes, rayProx);
        if (alpha === 1) break;
        const stepAlpha: number = Math.min(1, alpha * (1 + BOUNDARY_NUDGE));
        for (let k: number = 0; k < size; ++k)
          rayCand.pushes[k] =
            rayCand.pushes[k]! + stepAlpha * (rayProx[k]! - rayCand.pushes[k]!);
        move(rayCand.pushes, rayCand.speeds);
        trialScales.set(scales);
        let rayAfter: number = residualOf(rayCand, trialScales, escMerit);
        for (let nk: number = 0; nk < ESCAPE_BOUNDARY_POLISH && rayAfter > STILL; ++nk) {
          stepTogether(
            inverse,
            aims,
            rayCand.pushes,
            rayCand.speeds,
            0,
            null,
            work,
            rayPushes,
          );
          // Cap tangential rotation steps along circular friction cones so tiny-slip
          // rim turns converge smoothly instead of overshooting the circle tangent.
          let cap: number = 1;
          for (let i: number = 0; i < aims.length; ++i) {
            const { contact: { row, wide, friction } } = aims[i]!;
            if (!wide || friction <= 0 || rayCand.pushes[row]! <= 0) continue;
            const radius: number = friction * rayCand.pushes[row]!;
            const turn: number = AutoMovieGeometryMath.hypot(
              rayPushes[row + 1]! - rayCand.pushes[row + 1]!,
              rayPushes[row + 2]! - rayCand.pushes[row + 2]!,
            );
            if (turn > BOUNDARY_TURN_CAP * radius) {
              const share: number = (BOUNDARY_TURN_CAP * radius) / turn;
              if (share < cap) cap = share;
            }
          }
          for (let k: number = 0; k < size; ++k)
            rayCand.pushes[k] =
              rayCand.pushes[k]! + cap * (rayPushes[k]! - rayCand.pushes[k]!);
          move(rayCand.pushes, rayCand.speeds);
          trialScales.set(scales);
          rayAfter = residualOf(rayCand, trialScales, escMerit);
        }
        if (rayAfter <= STILL) {
          scales.set(trialScales);
          lastTouchResidual.max = 0;
          [state, change] = [rayCand, rayAfter];
          curMerit.sumSq = escMerit.sumSq;
          bestMerit = escMerit.sumSq;
          break;
        }
        if (projectCone(aims, rayCand.pushes)) move(rayCand.pushes, rayCand.speeds);
      }
      if (change <= STILL) continue;
    }
    if (rejected < NEWTON_BACKOFF) {
      const rawNext = stepTogether(
        inverse, aims, state.pushes, state.speeds, 0, null, work, raw ??= new Float64Array(size),
      );
      let trial = move(rawNext, trialSpeeds ??= new Float64Array(size));
      trialScales.set(scales);
      const trialMerit: { sumSq: number } = { sumSq: 0 };
      let after: number = residualOf(trial, trialScales, trialMerit);
      // When full unregularized Newton fails to contract the L2 natural merit (e.g.
      // nullspace rim trap or strongly coupled multi-foot sliding kink), try
      // minimum-norm regularized Newton and damped Newton backtracking line search.
      if (after > STILL && trialMerit.sumSq >= SLOW_NEWTON * curMerit.sumSq) {
        proximalTrial ??= new Float64Array(size);
        const proximal = proximalTrial;
        const regNext: Float64Array = stepTogether(
          inverse,
          aims,
          state.pushes,
          state.speeds,
          NULLSPACE_REGULARIZE,
          proximal,
          work,
          regularized ??= new Float64Array(size),
        );
        for (let c: number = 0; c < 2 + DAMP_STEPS.length && after > STILL; ++c) {
          const candidate: Float64Array =
            c === 0 ? regNext : c === 1 ? proximal : (damped ??= new Float64Array(size));
          if (c >= 2) {
            const alpha: number = DAMP_STEPS[c - 2]!;
            for (let k: number = 0; k < size; ++k)
              candidate[k] = state.pushes[k]! + alpha * (rawNext[k]! - state.pushes[k]!);
          }
          const candTrial = move(candidate, candidateSpeeds ??= new Float64Array(size));
          regScales.set(scales);
          const candMerit: { sumSq: number } = { sumSq: 0 };
          const candAfter: number = residualOf(candTrial, regScales, candMerit);
          if (candAfter <= STILL || candMerit.sumSq < trialMerit.sumSq) {
            bestTrial ??= { pushes: new Float64Array(size), speeds: new Float64Array(size) };
            bestTrial.pushes.set(candTrial.pushes);
            bestTrial.speeds.set(candTrial.speeds);
            trial = bestTrial;
            after = candAfter;
            trialMerit.sumSq = candMerit.sumSq;
            trialScales.set(regScales);
          }
        }
      }
      if (trialMerit.sumSq < curMerit.sumSq || after <= STILL) {
        scales.set(trialScales);
        lastTouchResidual.max = 0;
        state.pushes.set(trial.pushes);
        state.speeds.set(trial.speeds);
        change = after;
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
  state = move(state.pushes, state.speeds);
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

/** Maximum sequential active-set blocking steps along proximal nullspace rays during escape. */
const ESCAPE_BOUNDARY_STEPS: number = 8;

/** Maximum trust-capped Alart-Curnier Newton polish steps after a cone-boundary blocking step. */
const ESCAPE_BOUNDARY_POLISH: number = 24;

/** Maximum tangential step as a share of the active friction cone radius during boundary polish. */
const BOUNDARY_TURN_CAP: number = 0.25;

/** Relative step nudge past the exact cone/normal intersection so the hit contact flips active set. */
const BOUNDARY_NUDGE: number = 1e-4;

/**
 * Find the smallest blocking step `alpha` in `(0, 1)` where the ray
 * `from + alpha * (to - from)` first hits a contact's normal non-negativity plane
 * or crosses its Coulomb friction cone boundary from strictly inside.
 *
 * @returns The step, above 0, or 1 when nothing blocks the ray.
 */
function findConeBoundaryStep(
  aims: readonly IImpactAim[],
  from: Float64Array,
  to: Float64Array,
): number {
  let alpha: number = 1;
  for (let i: number = 0; i < aims.length; ++i) {
    const { contact: { row, wide, friction }, fixed } = aims[i]!;
    if (fixed !== null) continue;
    const pn: number = from[row]!;
    const dn: number = to[row]! - pn;
    if (pn > 0 && pn + dn < 0) {
      const hit: number = -pn / dn;
      if (hit > 0 && hit < alpha) alpha = hit;
    }
    if (!wide || friction <= 0 || pn <= 0) continue;
    const px: number = from[row + 1]!;
    const py: number = from[row + 2]!;
    const dx: number = to[row + 1]! - px;
    const dy: number = to[row + 2]! - py;
    const muPn: number = friction * pn;
    const muDn: number = friction * dn;
    const scale: number = Math.max(
      Math.abs(px),
      Math.abs(py),
      Math.abs(dx),
      Math.abs(dy),
      Math.abs(muPn),
      Math.abs(muDn),
    );
    // Opposed impulses can overflow, and an overflowed one has no ratio to the others.
    if (scale === 0 || scale === Infinity) continue;
    const spx: number = px / scale;
    const spy: number = py / scale;
    const sdx: number = dx / scale;
    const sdy: number = dy / scale;
    const smn: number = muPn / scale;
    const smd: number = muDn / scale;
    const c: number = spx * spx + spy * spy - smn * smn;
    // Only trace contacts currently strictly inside their friction cone.
    if (c >= -1e-12 * smn * smn) continue;
    const a: number = sdx * sdx + sdy * sdy - smd * smd;
    const b: number = 2 * (spx * sdx + spy * sdy - smn * smd);
    const disc: number = b * b - 4 * a * c;
    if (disc < 0) continue;
    const root: number = Math.sqrt(disc);
    let hit: number = 1;
    if (b >= 0) {
      const denom: number = b + root;
      if (denom > 0) hit = (-2 * c) / denom;
    } else if (a > 0) {
      hit = (-b + root) / (2 * a);
    }
    if (hit > 0 && hit < alpha) alpha = hit;
  }
  return alpha;
}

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
