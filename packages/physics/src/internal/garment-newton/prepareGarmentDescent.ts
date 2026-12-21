import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentPair } from "../garment-barrier/IGarmentPair";
import { prepareGarmentBarrier } from "../garment-barrier/prepareGarmentBarrier";
import type { IGarmentTerm } from "./IGarmentTerm";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { stiffenGarmentBarrier } from "./stiffenGarmentBarrier";

/** Root mean square Newton speed in m/s that ends a step, the driver's `PNTol`. */
const TOLERANCE: number = 1e-3;
/** Newton steps before the way taken counts, libuipc's `newton/semi_implicit/K_min`. */
const LEAST: number = 6;
/** Share of the way that a relaxing step may leave, its `newton/semi_implicit/beta_tol`. */
const UNTAKEN: number = 1e-3;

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
  contact: (terms: readonly IGarmentTerm[]) => { pairs: readonly IGarmentPair[]; stiffness: number };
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
  }) => boolean | null;
} {
  const { potential, contacts, masses, held, activation, offset, interval, steps } = props;
  const count: number = masses.length;
  const square: number = interval * interval;
  // The skin participates in contact queries, but has no Newton degrees of freedom.
  const { positions } = contacts;
  const size: number = 3 * count;
  const cloth: Float64Array = positions.subarray(0, size);
  const direction: Float64Array = contacts.steps.subarray(0, size);
  const still: Uint8Array = new Uint8Array(count);
  for (const i of held) still[i] = 1;
  const barrier = prepareGarmentBarrier(activation);
  const { clear, add, solve } = prepareGarmentSystem(still);
  const free: Float64Array = new Float64Array(size);
  const before: Float64Array = new Float64Array(size);
  const elastic: Float64Array = new Float64Array(size);
  const push: Float64Array = new Float64Array(size);
  const gradient: Float64Array = new Float64Array(size);
  const scaled: Float64Array = new Float64Array(9);
  let pairs: IGarmentPair[] = contacts.collect();
  let stiffness: { value: number; limit: number } | undefined;
  let linear: number | null = 0;
  const progress = { iterations: 0, speed: 0, share: 0 };

  const noopForce = (): void => {};
  const addPushForce = (i: number, fx: number, fy: number, fz: number): void => {
    if (i >= count || still[i]) return;
    push[3 * i]! += fx;
    push[3 * i + 1]! += fy;
    push[3 * i + 2]! += fz;
  };
  const addElasticBlock = (row: number, column: number, values: Float64Array): void => {
    for (let i: number = 0; i < 9; ++i) scaled[i] = square * values[i]!;
    add(row, column, scaled);
  };
  const addBarrierBlock = (row: number, column: number, values: Float64Array): void => {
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
    if (!potential.evaluate(cloth, elastic).success) return false;
    push.fill(0);
    barrier.differentiate(pairs, positions, addPushForce);
    for (let p: number = 0; p < count; ++p) {
      const m: number = masses[p]!;
      const b: number = 3 * p;
      gradient[b] = square * elastic[b]! + m * (cloth[b]! - free[b]!);
      gradient[b + 1] = square * elastic[b + 1]! + m * (cloth[b + 1]! - free[b + 1]!);
      gradient[b + 2] = square * elastic[b + 2]! + m * (cloth[b + 2]! - free[b + 2]!);
    }
    for (const term of terms) term.force(gradient);
    for (const i of held) gradient.fill(0, 3 * i, 3 * i + 3);
    if (stiffness === undefined && pairs.length > 0)
      stiffness = stiffenGarmentBarrier({ positions: cloth, masses, activation, offset,
        elastic: gradient, contact: push });
    return true;
  }

  return {
    free,
    linear: (): number | null => linear,
    progress: () => ({ ...progress }),
    contact: (terms) => ({ pairs, stiffness: slope(terms) ? stiffness?.value ?? 0 : 0 }),
    refresh: (): void => {
      pairs = contacts.collect();
    },
    descend: ({ terms, rest, gate, relaxing = false }): boolean | null => {
      /** Every energy but the barrier's, or null once a face collapses. */
      function store(): number | null {
        const response = potential.energy(cloth);
        if (!response.success) return null;
        let sum: number = square * (response.value.membrane + response.value.bending);
        for (let i: number = 0; i < count; ++i)
          sum += masses[i]! / 2 * ((cloth[3 * i]! - free[3 * i]!) ** 2 +
            (cloth[3 * i + 1]! - free[3 * i + 1]!) ** 2 + (cloth[3 * i + 2]! - free[3 * i + 2]!) ** 2);
        for (const term of terms) sum += term.energy();
        return sum;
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
        scaled.fill(0);
        for (let i: number = 0; i < count; ++i) {
          const m: number = masses[i]!;
          scaled[0] = m;
          scaled[4] = m;
          scaled[8] = m;
          add(i, i, scaled);
        }
        for (const term of terms) term.stiffen(add);
        const taut: boolean = potential.tangent(cloth, addElasticBlock);
        return taut && barrier.differentiate(pairs, positions, noopForce, addBarrierBlock, count) ? solve(direction) : null;
      }

      let energy: number = NaN;
      let descending: boolean = false;
      let closing: (() => boolean) | undefined;
      const record: number[] = [];
      let untaken: number = 1;
      for (let iteration: number = 0; ; ++iteration) {
        if (iteration === steps || !slope(terms)) return false;
        if (iteration === 0) energy = total() ?? NaN;
        for (let i: number = 0; i < size; ++i) gradient[i]! += (stiffness?.value ?? 0) * push[i]!;
        if (iteration === 0 && rest) {
          let peak: number = 0;
          for (let i: number = 0; i < count; ++i)
            peak = Math.max(peak, Math.hypot(
              gradient[3 * i]!, gradient[3 * i + 1]!, gradient[3 * i + 2]!) / (square * masses[i]!));
          if (rest(peak)) return null;
        }
        for (let i: number = 0; i < size; ++i) direction[i] = -gradient[i]!;
        if (!descending) {
          linear = newton();
          descending = linear === null;
        }

        before.set(cloth);
        const move = (part: number): void => {
          for (let i: number = 0; i < size; ++i) cloth[i] = before[i]! + part * direction[i]!;
        };
        let alpha: number = 1;
        for (move(alpha); store() === null && alpha > 0; move(alpha)) alpha /= 2;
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
          if (stiffness.value < stiffness.limit) closing = barrier.trackClosing(pairs, positions);
        }

        let sum: number = 0;
        for (let i: number = 0; i < size; ++i) sum += direction[i]! ** 2;
        const speed: number = Math.sqrt(sum / (count - held.size)) / interval;
        ++progress.iterations;
        progress.speed = speed;
        progress.share = alpha;
        record.push(speed);
        if (record.length > 3) record.shift();
        // Three Newton steps in a row must meet the tolerance. A gradient step never does.
        if (!descending && iteration >= LEAST) untaken *= 1 - alpha;
        const done: boolean = !descending &&
          ((record.length === 3 && Math.max(...record) <= TOLERANCE) || (relaxing && untaken <= UNTAKEN));
        if (alpha < 1e-8 && feasible > 1e-8) {
          // A tiny step is expected once the Newton step itself is.
          if (!descending && speed < TOLERANCE) record.splice(0, 3, speed, speed, speed);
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
