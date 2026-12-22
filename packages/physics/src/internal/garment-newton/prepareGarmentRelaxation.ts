import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentImpact } from "../garment-barrier/IGarmentImpact";
import { classifyGarmentPair } from "../garment-barrier/classifyGarmentPair";
import { differentiateGarmentPair } from "../garment-barrier/differentiateGarmentPair";
import { garmentPairBasis } from "../garment-barrier/garmentPairBasis";
import { readGarmentPair } from "../garment-barrier/readGarmentPair";
import type { IGarmentTerm } from "./IGarmentTerm";
import type { prepareGarmentIncrement } from "./prepareGarmentIncrement";
import type { prepareGarmentSystem } from "./prepareGarmentSystem";

/** Penalty per kilogram and squared second, libuipc's `contact/al-ipc/mu_scale_fem`. */
const PENALTY: number = 5e7;
/** Weight that a pair keeps for each solve without a load, its `contact/al-ipc/decay_factor`. */
const DECAY: number = 0.3;
/** Solves without a load after which a pair leaves, its `al_inactive_count_limit(0.3)`. */
const IDLE: number = 3;
/** Halvings of one Newton step, its `line_search/max_iter`. */
const HALVINGS: number = 8;
/** Smallest share worth taking, its `contact/al-ipc/alpha_lower_bound`. */
const SMALLEST: number = 1e-6;
/** Whole solves before the way taken counts, its `newton/semi_implicit/K_min`. */
const LEAST: number = 6;

/** One pair held apart by a linear constraint on its distance to contact range. */
interface IConstraint extends Omit<IGarmentImpact, "time"> {
  readonly penalty: number;
  multiplier: number;
  /** Solves since the pair last carried a load. */
  idle: number;
  weight: number;
  /** Gradient of the distance at each vertex, and the constant of its linear form. */
  readonly slope: Float64Array;
  constant: number;
  /** Distance that slack and multiplier ask of the current solve. */
  aim: number;
}

/**
 * Let a cloth travel far through one implicit Euler step while contacts stop it.
 *
 * libuipc 60ff5bae (Apache-2.0), `src/backends/cuda/engine/advance_al.cu`, with
 * `active_set_system/global_active_set_manager.cu`, `al_active_set_math.h` and
 * `engine/al_progress.h`, tested by `apps/tests/backends/cuda/al_active_set_math.cu`.
 * A barrier cuts the step of the whole cloth at its first contact. Here the solved
 * pose may cross a surface. A second pose follows it only as far as the continuous
 * check admits, and each pair that stops it joins the solve as a linear constraint
 * on its distance under an augmented Lagrangian. The step ends once the second pose
 * has taken nearly all of the way, and only that pose leaves it.
 *
 * Differences from the source: the linear system is solved directly, a pair weighs
 * its lightest free vertex, and the caller sets the share of the way that may
 * remain.
 */
export function prepareGarmentRelaxation(props: {
  increment: ReturnType<typeof prepareGarmentIncrement>;
  system: ReturnType<typeof prepareGarmentSystem>;
  contacts: IGarmentContacts;
  /** Kilograms per cloth particle. */
  masses: readonly number[];
  /** Marks each particle that something holds with 1. */
  still: Uint8Array;
  activation: number;
  /** Seconds per step. */
  interval: number;
  /** Maximum Newton steps. */
  steps: number;
  /** Root mean square Newton speed in m/s that ends a solve. */
  tolerance: number;
  /** Share of the way that may remain. */
  untaken: number;
}): (terms: readonly IGarmentTerm[]) => {
  /** False when the Newton steps ran out, a face collapsed or a solve failed. */
  done: boolean;
  iterations: number;
  /** Root mean square speed of the last Newton step, and the share the last solve took. */
  speed: number;
  share: number;
  linear: number | null;
} {
  const { increment, system, contacts, masses, still, activation, interval, steps, tolerance } = props;
  const count: number = masses.length;
  const size: number = 3 * count;
  const total: number = contacts.positions.length / 3;
  const movable: number = still.reduce((sum, one) => sum - one, count);
  const cloth: Float64Array = contacts.positions.subarray(0, size);
  const travel: Float64Array = contacts.steps.subarray(0, size);
  const clear: Float64Array = new Float64Array(size);
  const pose: Float64Array = new Float64Array(size);
  const direction: Float64Array = new Float64Array(size);
  const vectors: Float64Array = new Float64Array(9);
  const gradient: Float64Array = new Float64Array(9);
  const scratch: Float64Array = new Float64Array(18);
  const block: Float64Array = new Float64Array(9);

  /** Take a pair's distance to contact range and its slope at the current positions. */
  function linearize(one: IConstraint): void {
    readGarmentPair(one.edges, one.vertices, contacts.positions, vectors);
    if (one.parallel > 0) {
      const x: number = vectors[1]! * vectors[5]! - vectors[2]! * vectors[4]!;
      const y: number = vectors[2]! * vectors[3]! - vectors[0]! * vectors[5]!;
      const z: number = vectors[0]! * vectors[4]! - vectors[1]! * vectors[3]!;
      if (x * x + y * y + z * z < one.parallel) {
        // Nearly parallel edges have no steady normal. Their end points still have pairs.
        one.idle = IDLE + 1;
        one.multiplier = 0;
      }
    }
    const type: number = classifyGarmentPair(one.edges, vectors);
    const distance: number = Math.sqrt(
      differentiateGarmentPair(one.edges, type, vectors, gradient, null, scratch));
    const [u, w, v] = one.edges ? garmentPairBasis.edges : garmentPairBasis.point;
    one.constant = distance - one.offset - activation;
    for (let i: number = 0; i < 4; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const slope: number = (u![i]! * gradient[k]! + w![i]! * gradient[3 + k]! +
          v![i]! * gradient[6 + k]!) / (2 * distance);
        one.slope[3 * i + k] = slope;
        if (one.vertices[i]! < count) one.constant -= slope * contacts.positions[3 * one.vertices[i]! + k]!;
      }
  }
  /** The linear form of the pair's distance to contact range. */
  function gap(one: IConstraint): number {
    let sum: number = one.constant;
    for (let i: number = 0; i < 4; ++i) {
      const p: number = 3 * one.vertices[i]!;
      if (p < size)
        sum += one.slope[3 * i]! * cloth[p]! + one.slope[3 * i + 1]! * cloth[p + 1]! +
          one.slope[3 * i + 2]! * cloth[p + 2]!;
    }
    return sum;
  }
  /** Fix each pair's slack for the coming solve. */
  function relax(active: readonly IConstraint[]): void {
    for (const one of active) {
      const load: number = one.multiplier / one.penalty;
      one.aim = Math.max(0, gap(one) - load) + load;
      one.weight = one.idle > IDLE ? 0 : 1;
      for (let i: number = 0; i < one.idle && one.weight > 0; ++i) one.weight *= DECAY;
    }
  }
  /** Add each pair's force and tangent to the solve. */
  function push(active: readonly IConstraint[]): void {
    for (const one of active) {
      const stiffness: number = one.weight * one.penalty;
      if (stiffness === 0) continue;
      const force: number = stiffness * (gap(one) - one.aim);
      for (let i: number = 0; i < 4; ++i) {
        const v: number = one.vertices[i]!;
        if (v >= count || still[v]) continue;
        for (let a: number = 0; a < 3; ++a) direction[3 * v + a]! -= force * one.slope[3 * i + a]!;
        for (let j: number = 0; j < 4; ++j) {
          const w: number = one.vertices[j]!;
          if (w > v) continue;
          for (let a: number = 0; a < 3; ++a)
            for (let b: number = 0; b < 3; ++b)
              block[3 * a + b] = stiffness * one.slope[3 * i + a]! * one.slope[3 * j + b]!;
          system.add(v, w, block);
        }
      }
    }
  }
  function store(terms: readonly IGarmentTerm[], active: readonly IConstraint[]): number | null {
    let sum: number | null = increment.energy(terms);
    if (sum === null) return null;
    for (const one of active) sum += one.weight * one.penalty / 2 * (gap(one) - one.aim) ** 2;
    return sum;
  }
  /** Raise the multiplier of each pair that carries a load, and count the solves of any other. */
  function load(active: readonly IConstraint[]): void {
    for (const one of active) {
      const value: number = gap(one);
      if (value - one.multiplier / one.penalty > 0) {
        one.multiplier = 0;
        ++one.idle;
      } else {
        one.multiplier -= value * one.penalty;
        one.idle = 0;
      }
    }
  }
  function constrain({ edges, vertices, offset, parallel }: IGarmentImpact): IConstraint {
    let mass: number = Infinity;
    for (const v of vertices) if (v < count && !still[v]) mass = Math.min(mass, masses[v]!);
    return {
      edges, vertices, offset, parallel, penalty: mass * PENALTY * interval * interval,
      multiplier: 0, idle: 0, weight: 1, slope: new Float64Array(12), constant: 0, aim: 0,
    };
  }

  return (terms) => {
    let active: IConstraint[] = [];
    const places: Map<number, IConstraint[]> = new Map();
    const known = (edges: boolean, a: number, b: number, c: number, d: number): boolean =>
      places.get(a * total + c)?.some((one) =>
        one.edges === edges && one.vertices[1] === b && one.vertices[3] === d) ?? false;
    const progress = { iterations: 0, speed: 0, share: 0, linear: null as number | null };
    let left: number = 1;
    let solves: number = 0;
    const finish = (done: boolean): ReturnType<ReturnType<typeof prepareGarmentRelaxation>> => {
      cloth.set(clear);
      return { done, ...progress };
    };

    clear.set(cloth);
    while (progress.iterations < steps) {
      ++progress.iterations;
      relax(active);
      if (!increment.force(terms, direction)) return finish(false);
      for (let i: number = 0; i < size; ++i) direction[i] = -direction[i]!;
      system.clear();
      if (!increment.stiffen(terms, true)) return finish(false);
      push(active);
      progress.linear = system.solve(direction);
      if (progress.linear === null) return finish(false);
      let sum: number = 0;
      for (let i: number = 0; i < size; ++i) sum += direction[i]! * direction[i]!;
      progress.speed = Math.sqrt(sum / movable) / interval;
      const resting: boolean = progress.speed <= tolerance;

      const before: number | null = store(terms, active);
      if (before === null) return finish(false);
      pose.set(cloth);
      let part: number = 1;
      for (let halvings: number = 0; ; ++halvings, part /= 2) {
        for (let i: number = 0; i < size; ++i) cloth[i] = pose[i]! + part * direction[i]!;
        const after: number | null = store(terms, active);
        // The source keeps the last trial too.
        if ((after !== null && (after <= before || resting)) || halvings === HALVINGS) break;
      }
      // A shortened step has not solved these constraints yet.
      if (part < 1 && !resting) continue;

      load(active);
      pose.set(cloth);
      for (let i: number = 0; i < size; ++i) travel[i] = pose[i]! - clear[i]!;
      cloth.set(clear);
      const { share, pairs } = contacts.impacts(known);
      progress.share = share > SMALLEST ? share : 0;
      active = active.filter((one) => one.idle <= IDLE);
      for (const pair of pairs) active.push(constrain(pair));
      places.clear();
      for (const one of active) {
        const place: number = one.vertices[0] * total + one.vertices[2];
        const list: IConstraint[] | undefined = places.get(place);
        if (list) list.push(one);
        else places.set(place, [one]);
      }
      for (let i: number = 0; i < size; ++i) clear[i]! += progress.share * travel[i]!;
      cloth.set(clear);
      for (const one of active) linearize(one);
      if (++solves >= LEAST) left *= 1 - progress.share;
      if (left <= props.untaken) return finish(true);
      cloth.set(pose);
    }
    return finish(false);
  };
}
