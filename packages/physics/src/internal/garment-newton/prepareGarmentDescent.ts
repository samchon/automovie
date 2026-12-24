import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentPair } from "../garment-barrier/IGarmentPair";
import { prepareGarmentBarrier } from "../garment-barrier/prepareGarmentBarrier";
import type { IGarmentTerm } from "./IGarmentTerm";
import { prepareGarmentIncrement } from "./prepareGarmentIncrement";
import { prepareGarmentRelaxation } from "./prepareGarmentRelaxation";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { stiffenGarmentBarrier } from "./stiffenGarmentBarrier";

/**
 * Minimize the energy of one implicit Euler step after another.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/IMPLICIT_EULER.h`,
 * `Advance_One_Step_IE_Discrete_Shell` and `Line_Search`. Each step minimizes
 * inertia, the squared interval times the elastic energy, and the barrier by
 * projected Newton: solve the tangent against the gradient, halve the step until
 * the sheet stays admissible, cut it at the first contact, then halve it until
 * the energy does not rise. A tangent that is not positive definite, or a search
 * that stalls, follows the gradient until a gradient step is no longer tiny.
 *
 * Differences from the source: the first barrier stiffness is IPC Toolkit's force
 * balance, each pair has its own offset, and the backtracking also ends when its
 * step underflows to zero.
 *
 * A relaxing step may end earlier by libuipc 60ff5bae (Apache-2.0),
 * `src/backends/cuda/engine/advance_ipc.cu`, `semi_implicit_converged`, with
 * Algorithm 1 of arXiv 2512.12151: each Newton step leaves the share of the way
 * that its line search did not take, and the product of these shares tells what is
 * left of the first one.
 *
 * One first contact cuts the step of the whole cloth. A travelling step therefore
 * follows `prepareGarmentRelaxation` instead, and the barrier takes over from the
 * clear pose it leaves.
 */
export function prepareGarmentDescent(props: {
  potential: Fabric.IPotential;
  contacts: IGarmentContacts;
  /** Kilograms per cloth particle. */
  masses: readonly number[];
  /** Cloth particles that something holds, as it holds every vertex of the body. */
  held: ReadonlySet<number>;
  activation: number;
  offset: number;
  /** Seconds per step. */
  interval: number;
  /** Maximum Newton steps. */
  steps: number;
}): {
  /** Where inertia and weight alone would take each cloth particle, written by the caller. */
  free: Float64Array;
  /** Residual of the last linear solve relative to its right side, or null when its tangent was not positive definite. */
  linear: () => number | null;
  /**
   * The pairs in contact range now and the barrier's stiffness against the given
   * terms, for a lagged friction.
   */
  contact: (
    terms: readonly IGarmentTerm[],
  ) => { pairs: readonly IGarmentPair[]; stiffness: number };
  /** Find the pairs again after the caller moved something. */
  refresh: () => void;
  /**
   * Newton steps of every descent so far, the source's `PNIterCount`, and of the
   * last one its root mean square speed in m/s and the share of it taken.
   */
  progress: () => { iterations: number; speed: number; share: number };
  /**
   * Descend from the current positions. `rest` ends the step at once when no free
   * particle's residual force accelerates it beyond the limit, and then the
   * result is null. Return false when the budget runs out or a face collapses.
   */
  descend: (step: {
    terms: readonly IGarmentTerm[];
    rest?: (acceleration: number) => boolean;
    /**
     * Ends a step that moves something to its place: true once it is there, null
     * after the terms changed. It replaces the tolerance.
     */
    gate?: (iteration: number, near: boolean) => boolean | null;
    /**
     * The step only leads toward rest, so it also ends once the Newton steps have
     * together taken nearly all of their way, and the next one takes the rest.
     */
    relaxing?: boolean;
    /**
     * The step only leads toward rest and travels far, so contacts stop each part
     * of the cloth on its own instead of the whole. It takes neither `rest` nor
     * `gate`.
     */
    travelling?: boolean;
    /** Newton steps of this one, by default as many as any. */
    limit?: number;
  }) => boolean | null;
} {
  const { potential, contacts, masses, held, activation, offset, interval, steps } = props;
  const count: number = masses.length;
  // The skin participates in contact queries, but has no Newton degrees of freedom.
  const { positions } = contacts;
  const size: number = 3 * count;
  const cloth: Float64Array = positions.subarray(0, size);
  const direction: Float64Array = contacts.steps.subarray(0, size);
  const still: Uint8Array = new Uint8Array(count);
  for (const i of held) still[i] = 1;
  const barrier = prepareGarmentBarrier(activation);
  const system = prepareGarmentSystem(still);
  const { clear, add, solve, reuseSolve } = system;
  const increment = prepareGarmentIncrement({
    potential,
    cloth,
    masses,
    still,
    interval,
    add,
  });
  const travel = prepareGarmentRelaxation({
    increment,
    system,
    contacts,
    potential,
    masses,
    still,
    activation,
    interval,
  });
  const { free } = increment;
  const before: Float64Array = new Float64Array(size);
  const push: Float64Array = new Float64Array(size);
  const gradient: Float64Array = new Float64Array(size);
  const prevX: Float64Array = new Float64Array(size);
  const prevGrad: Float64Array = new Float64Array(size);
  const lbfgsS: readonly Float64Array[] = Array.from(
    { length: LBFGS_HISTORY },
    () => new Float64Array(size),
  );
  const lbfgsY: readonly Float64Array[] = Array.from(
    { length: LBFGS_HISTORY },
    () => new Float64Array(size),
  );
  const lbfgsRho: Float64Array = new Float64Array(LBFGS_HISTORY);
  const lbfgsAlpha: Float64Array = new Float64Array(LBFGS_HISTORY);
  const scaled: Float64Array = new Float64Array(9);
  let pairs: IGarmentPair[] = contacts.collect();
  let stiffness: { value: number; limit: number } | undefined;
  let linear: number | null = 0;
  const progress = { iterations: 0, speed: 0, share: 0 };

  const addPushForce = (
    i: number,
    fx: number,
    fy: number,
    fz: number,
  ): void => {
    if (i >= count || still[i]) return;
    push[3 * i]! += fx;
    push[3 * i + 1]! += fy;
    push[3 * i + 2]! += fz;
  };
  const addBarrierBlock = (
    row: number,
    column: number,
    values: Float64Array,
  ): void => {
    if (row >= count || column >= count) return;
    const k: number = stiffness?.value ?? 0;
    for (let i: number = 0; i < 9; ++i) scaled[i] = k * values[i]!;
    add(row, column, scaled);
  };

  /**
   * Write the gradient of every energy but the barrier's and the barrier's at unit
   * stiffness, which the first call with a contact weighs against each other.
   * Return false once a face collapses.
   */
  function slope(terms: readonly IGarmentTerm[]): boolean {
    if (!increment.force(terms, gradient)) return false;
    push.fill(0);
    barrier.differentiate(pairs, positions, addPushForce);
    if (stiffness === undefined && pairs.length > 0)
      stiffness = stiffenGarmentBarrier({ positions: cloth, masses, activation, offset,
        elastic: gradient, contact: push });
    return true;
  }

  return {
    free,
    linear: (): number | null => linear,
    progress: () => ({ ...progress }),
    contact: (terms) => ({ pairs, stiffness: slope(terms) ? (stiffness?.value ?? 0) : 0 }),
    refresh: (): void => {
      pairs = contacts.collect();
    },
    descend: (
      { terms, rest, gate, relaxing = false, travelling = false, limit = steps },
    ): boolean | null => {
      if (travelling) {
        // Within contact range of its goal the barrier sees the same pairs.
        const result = travel.solve(terms, (from, to) => {
          let sum: number = 0;
          for (let i: number = 0; i < size; ++i)
            sum += (to[i]! - from[i]!) ** 2;
          return sum <= (count - held.size) * activation * activation;
        }, limit);
        progress.iterations += result.iterations;
        progress.speed = result.speed;
        progress.share = result.share;
        linear = result.linear;
        pairs = contacts.collect();
        return result.done;
      }
      /** Every energy but the barrier's, or null once a face collapses. */
      function store(): number | null {
        return increment.energy(terms);
      }
      /** Total energy, or null outside the admitted domain. */
      function total(): number | null {
        const sum: number | null = store();
        const near: number | null = sum === null ? null : barrier.energy(pairs, positions);
        return sum === null || near === null ? null : sum + (stiffness?.value ?? 0) * near;
      }
      /** Write the Newton step over the gradient, or return null without a positive definite tangent. */
      function newton(): number | null {
        clear();
        increment.stiffen(terms, relaxing);
        return barrier.differentiate(pairs, positions, null, addBarrierBlock, count) ? solve(direction) : null;
      }

      let energy: number = NaN;
      let descending: boolean = false;
      let closing: (() => boolean) | undefined;
      const record: number[] = [];
      let untaken: number = 1;
      let hasFactor: boolean = false;
      let prevValid: boolean = false;
      let reuseAge: number = 0;
      let lastAlpha: number = 1;
      let lastFactorStiffness: number = 0;
      let lastFactorPairs: number = 0;
      let lbfgsCount: number = 0;
      let lbfgsHead: number = 0;
      for (let iteration: number = 0;; ++iteration) {
        if (iteration === limit || !slope(terms)) return false;
        if (iteration === 0) energy = total() ?? NaN;
        for (let i: number = 0; i < size; ++i)
          gradient[i]! += (stiffness?.value ?? 0) * push[i]!;
        if (iteration === 0 && rest) {
          let peak: number = 0;
          for (let i: number = 0; i < count; ++i)
            peak = Math.max(peak, Math.hypot(
              gradient[3 * i]!, gradient[3 * i + 1]!, gradient[3 * i + 2]!) / (interval * interval * masses[i]!));
          if (rest(peak)) return null;
        }
        if (prevValid && hasFactor) {
          const slot: number = lbfgsHead;
          const sBuf: Float64Array = lbfgsS[slot]!;
          const yBuf: Float64Array = lbfgsY[slot]!;
          let sy: number = 0;
          let ss: number = 0;
          let yy: number = 0;
          for (let i: number = 0; i < size; ++i) {
            const si: number = cloth[i]! - prevX[i]!;
            const yi: number = gradient[i]! - prevGrad[i]!;
            sBuf[i] = si;
            yBuf[i] = yi;
            sy += si * yi;
            ss += si * si;
            yy += yi * yi;
          }
          if (sy > 1e-12 * Math.sqrt(ss * yy)) {
            lbfgsRho[slot] = 1 / sy;
            lbfgsHead = (slot + 1) % LBFGS_HISTORY;
            if (lbfgsCount < LBFGS_HISTORY) ++lbfgsCount;
          }
        }
        const curStiffness: number = stiffness?.value ?? 0;
        const nearEnd: boolean = record.length >= 2 && Math.max(...record) <= 5 * TOLERANCE;
        const canReuse: boolean =
          !descending &&
          hasFactor &&
          reuseAge < MAX_FACTOR_REUSE &&
          lastAlpha >= 0.5 &&
          curStiffness === lastFactorStiffness &&
          Math.abs(pairs.length - lastFactorPairs) <= Math.max(8, lastFactorPairs >> 5) &&
          !nearEnd;
        let usedReuse: boolean = false;
        if (canReuse) {
          for (let i: number = 0; i < size; ++i) direction[i] = -gradient[i]!;
          for (let k: number = 0; k < lbfgsCount; ++k) {
            const idx: number = (lbfgsHead - 1 - k + LBFGS_HISTORY) % LBFGS_HISTORY;
            const sBuf: Float64Array = lbfgsS[idx]!;
            const yBuf: Float64Array = lbfgsY[idx]!;
            let sq: number = 0;
            for (let i: number = 0; i < size; ++i)
              sq += sBuf[i]! * direction[i]!;
            const ak: number = lbfgsRho[idx]! * sq;
            lbfgsAlpha[k] = ak;
            for (let i: number = 0; i < size; ++i)
              direction[i]! -= ak * yBuf[i]!;
          }
          if (reuseSolve(direction)) {
            for (let k: number = lbfgsCount - 1; k >= 0; --k) {
              const idx: number = (lbfgsHead - 1 - k + LBFGS_HISTORY) % LBFGS_HISTORY;
              const sBuf: Float64Array = lbfgsS[idx]!;
              const yBuf: Float64Array = lbfgsY[idx]!;
              let yq: number = 0;
              for (let i: number = 0; i < size; ++i)
                yq += yBuf[i]! * direction[i]!;
              const coeff: number = lbfgsAlpha[k]! - lbfgsRho[idx]! * yq;
              for (let i: number = 0; i < size; ++i)
                direction[i]! += coeff * sBuf[i]!;
            }
            for (const i of held) direction.fill(0, 3 * i, 3 * i + 3);
            let gd: number = 0;
            let gg: number = 0;
            let dd: number = 0;
            for (let i: number = 0; i < size; ++i) {
              const gi: number = gradient[i]!;
              const di: number = direction[i]!;
              gd += gi * di;
              gg += gi * gi;
              dd += di * di;
            }
            if (gd < 0 && gd * gd >= 1e-4 * gg * dd) {
              usedReuse = true;
              ++reuseAge;
              linear = 0;
            }
          }
        }
        if (!usedReuse) {
          for (let i: number = 0; i < size; ++i) direction[i] = -gradient[i]!;
          if (!descending) {
            linear = newton();
            descending = linear === null;
            hasFactor = !descending;
            reuseAge = 0;
            lbfgsCount = 0;
            lbfgsHead = 0;
            lastFactorStiffness = curStiffness;
            lastFactorPairs = pairs.length;
          }
        }
        prevX.set(cloth);
        prevGrad.set(gradient);
        prevValid = true;

        before.set(cloth);
        const move = (part: number): void => {
          for (let i: number = 0; i < size; ++i)
            cloth[i] = before[i]! + part * direction[i]!;
        };
        let alpha: number = 1;
        for (move(alpha); store() === null && alpha > 0; move(alpha))
          alpha /= 2;
        cloth.set(before);
        alpha = contacts.advance(alpha);
        const feasible: number = alpha;
        let next: number | null;
        for (;;) {
          move(alpha);
          if (alpha > 0) {
            const sum: number | null = store();
            if (sum === null || sum > energy) {
              alpha /= 2;
              continue;
            }
            pairs = contacts.collect();
            const near: number | null = barrier.energy(pairs, positions);
            next = near === null ? null : sum + (stiffness?.value ?? 0) * near;
          } else {
            pairs = contacts.collect();
            next = total();
          }
          if ((next !== null && next <= energy) || alpha <= 0) break;
          alpha /= 2;
        }
        energy = next!;
        if (stiffness && stiffness.value < stiffness.limit) {
          if (closing?.()) {
            stiffness.value = Math.min(stiffness.limit, stiffness.value * 2);
            energy = total()!;
          }
          if (stiffness.value < stiffness.limit)
            closing = barrier.trackClosing(pairs, positions);
        }

        let sum: number = 0;
        for (let i: number = 0; i < size; ++i) sum += direction[i]! ** 2;
        const speed: number = Math.sqrt(sum / (count - held.size)) / interval;
        ++progress.iterations;
        progress.speed = speed;
        progress.share = alpha;
        record.push(speed);
        if (record.length > 3) record.shift();
        lastAlpha = alpha;
        // Three Newton steps in a row must meet the tolerance. A gradient step never does.
        if (!descending && iteration >= LEAST) untaken *= 1 - alpha;
        let done: boolean = !descending &&
          ((record.length === 3 && Math.max(...record) <= TOLERANCE) || (relaxing && untaken <= UNTAKEN));
        if (done && usedReuse) {
          // Certify convergence with an exact fresh Newton factorization.
          done = false;
          hasFactor = false;
        }
        if (alpha < 1e-8 && feasible > 1e-8) {
          if (usedReuse) {
            // Reused factor stalled; refresh exact Newton before falling back to gradient.
            hasFactor = false;
          } else if (!descending && speed < TOLERANCE)
            record.splice(0, 3, speed, speed, speed);
          else descending = true;
        } else descending = false;
        if (!gate) {
          if (done) return true;
          continue;
        }
        const reached: boolean | null = gate(iteration, Math.max(...record) < 10 * TOLERANCE);
        if (reached) return true;
        if (reached === null) energy = total()!;
      }
    },
  };
}
/** Root mean square Newton speed in m/s that ends a step, the driver's `PNTol`. */
const TOLERANCE: number = 1e-3;
/** Newton steps before the way taken counts, libuipc's `newton/semi_implicit/K_min`. */
const LEAST: number = 6;
/** Share of the way that a relaxing step may leave, its `newton/semi_implicit/beta_tol`. */
const UNTAKEN: number = 1e-3;
/** Maximum L-BFGS secant pairs retained between exact LDL^T factorizations. */
const LBFGS_HISTORY: number = 5;

/** Maximum consecutive lagged-factor L-BFGS steps before refreshing exact LDL^T. */
const MAX_FACTOR_REUSE: number = 3;
