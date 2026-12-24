import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentImpact } from "../garment-barrier/IGarmentImpact";
import { classifyGarmentPair } from "../garment-barrier/classifyGarmentPair";
import { differentiateGarmentPair } from "../garment-barrier/differentiateGarmentPair";
import { garmentPairBasis } from "../garment-barrier/garmentPairBasis";
import { readGarmentPair } from "../garment-barrier/readGarmentPair";
import type { IGarmentLoad } from "./IGarmentLoad";
import type { IGarmentTerm } from "./IGarmentTerm";
import type { prepareGarmentIncrement } from "./prepareGarmentIncrement";
import type { prepareGarmentSystem } from "./prepareGarmentSystem";

/**
 * Let a cloth travel far through one implicit Euler step while contacts stop it.
 *
 * A barrier cuts the step of the whole cloth at its first contact. Here the solved
 * pose may cross a surface. A second pose follows it only as far as the continuous
 * check admits, and each pair that stops it joins the solve as a linear constraint
 * on its distance. Only that second pose leaves the step.
 *
 * Surfaces that move have a goal. The solved pose meets them there, and they travel
 * beside the second pose by the same share. The pairs and their forces outlive a
 * step, so the next one starts from them.
 *
 * Differences from the active set that it follows:
 *
 * - The linear system is solved directly, and one factor serves all pairs of a solve:
 *   the alternating direction method of multipliers moves the loads between them.
 * - A pair that presses is as stiff as the cloth itself against opening it, read from the
 *   tangent's diagonal blocks. The source weighs every pair by a chosen multiple of its
 *   mass. A pair that lies apart is weighed by its mass here too: its aim follows the
 *   distance only as fast as the penalty lets the vertices go, and the stiffness of the
 *   cloth would hold two free pieces together. That method converges only once the
 *   penalties stay fixed after finitely many changes, so a pair that lost its load and presses again keeps the
 *   cloth's stiffness until the step ends. The stiffer penalty holds a pair back that
 *   opens under it, so such a pair has to settle as an open one does.
 * - The change of one round understates how far the rounds still go when they converge
 *   slowly. When each change is `rate` times the last, the changes to come add up as a
 *   geometric series to `rate / (1 - rate)` times it, and the tolerance holds for that.
 * - The caller says how exact a step has to be. The source ends once the clear pose has
 *   left a chosen share of all ways, or bounds a speed. A buckled cloth has many folds
 *   of nearly the same energy and creeps between them for hundreds of solves, which a
 *   bound on the speed waits for. No solve raises the energy, so the implicit step stays
 *   stable wherever it ends, and the fold goes on in the next one.
 * - The surfaces need no solve for the last of their way. Once it is shorter than the
 *   contact range, they take it beside the resting clear pose where the continuous check
 *   lets them. Otherwise a step would last until nothing at all stops the cloth.
 * - A pair without load leaves once it is farther away than the last solve moved its
 *   vertices beside each other. One that comes back stays, so the pairs cannot take
 *   turns.
 *
 * @reference libuipc 60ff5bae (Apache-2.0), `src/backends/cuda/engine/advance_al.cu`, with
 *   `active_set_system/global_active_set_manager.cu`, `al_active_set_math.h` and
 *   `engine/al_progress.h`, tested by `apps/tests/backends/cuda/al_active_set_math.cu`:
 *   the solved pose, the clear pose and the active set.
 * @reference Boyd, Parikh, Chu, Peleato and Eckstein, "Distributed Optimization and
 *   Statistical Learning via the Alternating Direction Method of Multipliers" (2011):
 *   section 3 for the rounds, 3.4.1 for penalties that become fixed and 3.4.2 for one
 *   penalty per constraint.
 */
export function prepareGarmentRelaxation(props: {
  increment: ReturnType<typeof prepareGarmentIncrement>;
  system: ReturnType<typeof prepareGarmentSystem>;
  contacts: IGarmentContacts;
  potential: Fabric.IPotential;
  /** Kilograms per cloth particle. */
  masses: readonly number[];
  /** Marks each particle that something holds with 1. */
  still: Uint8Array;
  activation: number;
  /** Seconds per step. */
  interval: number;
}): {
  /**
   * Where each vertex of the surfaces stands at the end of the step, written by the
   * caller. They stand still until then.
   */
  goal: Float64Array;
  /** The contacts that pushed at the end of the last step. */
  loads: () => readonly IGarmentLoad[];
  /**
   * @param settles Whether the way between two poses is too short to matter, given
   *   whether the pairs of the last solve shared their loads. Asked for the way of the
   *   last solve and for what the clear pose still lacks of it, once the surfaces have
   *   arrived.
   * @param steps Maximum Newton steps.
   */
  solve: (
    terms: readonly IGarmentTerm[],
    settles: (
      from: Float64Array,
      to: Float64Array,
      balanced: boolean,
    ) => boolean,
    steps: number,
  ) => {
    /** False when the Newton steps ran out, a face collapsed or a solve failed. */
    done: boolean;
    iterations: number;
    /** Root mean square speed of the last Newton step, and the share the last solve took. */
    speed: number;
    share: number;
    linear: number | null;
  };
} {
  const { increment, system, contacts, potential, masses, still, activation, interval } = props;
  const { resolution } = potential;
  const count: number = still.length;
  const size: number = 3 * count;
  const total: number = contacts.positions.length / 3;
  const movable: number = still.reduce((sum, one) => sum - one, count);
  const square: number = interval * interval;
  const cloth: Float64Array = contacts.positions.subarray(0, size);
  const travel: Float64Array = contacts.steps.subarray(0, size);
  /** The surfaces beside the clear pose, and what they still have to travel. */
  const solid: Float64Array = contacts.positions.subarray(size);
  const solidTravel: Float64Array = contacts.steps.subarray(size);
  const goal: Float64Array = solid.slice();
  let active: IConstraint[] = [];
  /** Where the pose and the surfaces of the model stood before the last solve. */
  const before: Float64Array = new Float64Array(contacts.positions.length);
  const clear: Float64Array = new Float64Array(size);
  const pose: Float64Array = new Float64Array(size);
  const solution: Float64Array = new Float64Array(size);
  const force: Float64Array = new Float64Array(size);
  const direction: Float64Array = new Float64Array(size);
  /** Diagonal blocks of the tangent without the pairs, and their inverses. */
  const blocks: Float64Array = new Float64Array(9 * count);
  const compliances: Float64Array = new Float64Array(9 * count);
  /** Open pairs of each particle. */
  const crowds: Int32Array = new Int32Array(count);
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
      one.steady = x * x + y * y + z * z >= one.parallel;
    }
    const type: number = classifyGarmentPair(one.edges, vectors);
    const distance: number = Math.sqrt(
      differentiateGarmentPair(
        one.edges,
        type,
        vectors,
        gradient,
        null,
        scratch,
      ),
    );
    const [u, w, v] = one.edges
      ? garmentPairBasis.edges
      : garmentPairBasis.point;
    one.constant = distance - one.offset - activation;
    for (let i: number = 0; i < 4; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const slope: number = (u![i]! * gradient[k]! + w![i]! * gradient[3 +
          k]! +
          v![i]! * gradient[6 + k]!) / (2 * distance);
        one.slope[3 * i + k] = slope;
        const at: number = 3 * one.vertices[i]! + k;
        one.constant +=
          slope * ((at < size ? 0 : goal[at - size]!) -
          contacts.positions[at]!);
      }
  }
  /** Take how the current tangent, and the mass alone, answer a push along the pair's slope. */
  function weigh(one: IConstraint): void {
    let sum: number = 0;
    let free: number = 0;
    let crowd: number = 1;
    for (let i: number = 0; i < 4; ++i) {
      const v: number = one.vertices[i]!;
      if (v >= count || still[v]) continue;
      for (let a: number = 0; a < 3; ++a) {
        let way: number = 0;
        for (let b: number = 0; b < 3; ++b)
          way += compliances[9 * v +
          3 * a +
          b]! * one.slope[3 * i +
          b]!;
        sum += way * one.slope[3 * i + a]!;
        free += one.slope[3 * i + a]! ** 2 / masses[v]!;
      }
      crowd = Math.max(crowd, crowds[v]!);
    }
    one.firm = 1 / sum;
    // All open pairs of a particle together weigh no more than the particle.
    one.stiffness = one.open ? 1 / (free * crowd) : one.firm;
  }
  /** The part of the pair's linear form that a cloth pose or way adds. */
  function apply({ vertices, slope }: IConstraint, xyz: Float64Array): number {
    let sum: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const at: number = 3 * vertices[i]!;
      if (at < size)
        sum += slope[3 *
        i]! * xyz[at]! + slope[3 * i +
        1]! * xyz[at +
        1]! + slope[3 * i +
        2]! * xyz[at +
        2]!;
    }
    return sum;
  }
  /** Add a push along the pair's slope to a force on the cloth. */
  function press(
    { vertices, slope }: IConstraint,
    push: number,
    xyz: Float64Array,
  ): void {
    for (let i: number = 0; i < 4; ++i) {
      const at: number = 3 * vertices[i]!;
      if (at >= size || still[vertices[i]!]) continue;
      for (let k: number = 0; k < 3; ++k)
        xyz[at +
        k]! += push * slope[3 * i +
        k]!;
    }
  }
  /** Assemble the tangent of the step and of its pairs. */
  function stiffen(terms: readonly IGarmentTerm[]): void {
    system.clear();
    increment.stiffen(terms, true);
    system.readDiagonal(blocks);
    invert(blocks, compliances, still);
    crowds.fill(0);
    for (const one of active) {
      if (one.eased && one.multiplier > 0) one.settled = true;
      one.open =
        !one.settled && one.multiplier === 0 && one.constant + apply(one, cloth) > 0;
      if (one.open && one.steady)
        for (const v of one.vertices) if (v < count) ++crowds[v]!;
    }
    for (const one of active) {
      weigh(one);
      if (!one.steady) continue;
      for (let i: number = 0; i < 4; ++i) {
        const v: number = one.vertices[i]!;
        if (v >= count || still[v]) continue;
        for (let j: number = 0; j < 4; ++j) {
          const w: number = one.vertices[j]!;
          if (w > v) continue;
          for (let a: number = 0; a < 3; ++a)
            for (let b: number = 0; b < 3; ++b)
              block[3 * a +
                b] =
                one.stiffness * one.slope[3 * i +
                a]! * one.slope[3 * j +
                b]!;
          system.add(v, w, block);
        }
      }
    }
  }
  /** Energy of the step and of its pairs, or null once a face collapses. */
  function store(terms: readonly IGarmentTerm[]): number | null {
    let sum: number | null = increment.energy(terms);
    if (sum === null) return null;
    for (const one of active)
      if (one.steady)
        sum += one.stiffness / 2 * (one.constant + apply(one, cloth) -
        one.aim) ** 2;
    return sum;
  }
  /** Slope along `direction` of the energy that `store` sums, over the whole way, or null once a face collapses. */
  function incline(terms: readonly IGarmentTerm[]): number | null {
    if (!increment.force(terms, force)) return null;
    let sum: number = 0;
    for (let i: number = 0; i < size; ++i) sum += force[i]! * direction[i]!;
    for (const one of active)
      if (one.steady)
        sum += one.stiffness * (one.constant + apply(one, cloth) -
        one.aim) * apply(one, direction);
    return sum;
  }
  /**
   * Write the way from `cloth` that the quadratic model and all pairs together ask for.
   * Return the residual of the first solve, or null without a positive definite tangent,
   * and whether the last round moved no load worth the resolution.
   */
  function balance(): { linear: number | null; balanced: boolean } {
    let linear: number | null = null;
    for (const one of active) {
      one.prior = one.multiplier;
      one.start = one.constant + apply(one, cloth);
      one.next = Math.max(one.start, one.multiplier / one.stiffness);
      one.slack = one.next - one.multiplier / one.stiffness;
    }
    /** Length of the last round's changes, and how many times as far the rounds still go. */
    let last: number = Infinity;
    let rest: number = 1;
    for (let round: number = 0; round < ROUNDS; ++round) {
      direction.set(force);
      for (const one of active) {
        one.aim = one.next;
        if (one.steady)
          press(one, one.stiffness * (one.aim - one.start), direction);
      }
      if (round === 0) {
        linear = system.solve(direction);
        if (linear === null) return { linear, balanced: false };
      } else system.reuseSolve(direction);
      let balanced: boolean = true;
      let changed: number = 0;
      for (const one of active) {
        if (!one.steady) continue;
        const { stiffness, slack } = one;
        one.value = one.start + apply(one, direction);
        const load: number = one.multiplier / stiffness;
        one.multiplier = Math.max(0, load - one.value) * stiffness;
        one.slack = Math.max(0, one.value - load);
        one.next = one.slack + one.multiplier / stiffness;
        const more: number = Math.abs(one.slack - slack);
        changed += more * more;
        if (balanced && (one.firm / 2 * ((one.value -
          one.slack) ** 2 +
          (one.open ? 0 : more * more)) >
            square * finest(one) || ((one.open ||
              one.multiplier === 0) &&
              more * rest > RELATIVE * (activation +
              Math.abs(one.value - one.start))))) balanced =
              false;
      }
      if (balanced) return { linear, balanced };
      changed = Math.sqrt(changed);
      const rate: number = changed / last;
      rest = rate < 1 ? Math.max(1, rate / (1 - rate)) : Infinity;
      last = changed;
    }
    return { linear, balanced: false };
  }
  /** Energy that a pair may leave open. */
  function finest({ vertices }: IConstraint): number {
    let least: number = Infinity;
    for (const v of vertices)
      if (v < count && !still[v]) least = Math.min(least, resolution[v]!);
    return least;
  }

  const places: Map<number, IConstraint[]> = new Map();
  const find = (
    edges: boolean,
    a: number,
    b: number,
    c: number,
    d: number,
  ): IConstraint | undefined =>
    places.get(a * total + c)?.find((one) =>
      one.edges === edges && one.vertices[1] === b && one.vertices[3] === d);
  const known = (
    edges: boolean,
    a: number,
    b: number,
    c: number,
    d: number,
  ): boolean =>
    find(edges, a, b, c, d)?.member ?? false;
  function constrain(
    { edges, vertices, offset, parallel }: IGarmentImpact,
  ): void {
    const old: IConstraint | undefined = find(edges, ...vertices);
    if (old) {
      old.member = true;
      old.kept = true;
      active.push(old);
      return;
    }
    const one: IConstraint = {
      edges,
      vertices,
      offset,
      parallel,
      multiplier: 0,
      member: true,
      kept: false,
      steady: true,
      slope: new Float64Array(12),
      prior: 0,
      open: false,
      eased: false,
      settled: false,
      firm: 0,
      stiffness: 0,
      constant: 0,
      start: 0,
      value: 0,
      aim: 0,
      slack: 0,
      next: 0,
    };
    active.push(one);
    const place: number = vertices[0] * total + vertices[2];
    const list: IConstraint[] | undefined = places.get(place);
    if (list) list.push(one);
    else places.set(place, [one]);
  }
  /** How far the pair's vertices moved beside each other in the last solve, squared. */
  function slip({ edges, vertices }: IConstraint): number {
    let most: number = 0;
    for (let i: number = 0; i < (edges ? 2 : 1); ++i)
      for (let j: number = edges ? 2 : 1; j < 4; ++j) {
        let sum: number = 0;
        for (let k: number = 0; k < 3; ++k) {
          const a: number = 3 * vertices[i]! + k;
          const b: number = 3 * vertices[j]! + k;
          sum += ((a < size ? cloth[a]! : goal[a - size]!) - before[a]! -
            (b < size ? cloth[b]! : goal[b - size]!) + before[b]!) ** 2;
        }
        most = Math.max(most, sum);
      }
    return most;
  }
  /** Mark each pressing pair that the last solve opened. */
  function ease(): void {
    for (const one of active)
      if (!one.open && one.steady && one.multiplier === 0 && one.slack > 0)
        one.eased = true;
  }
  /** Let each pair leave that carries nothing and lies beyond its vertices' way. */
  function release(): void {
    for (const one of active) {
      if (one.kept || one.multiplier > 0) continue;
      const far: number = one.constant + apply(one, cloth);
      one.member = far <= 0 || far * far <= slip(one);
    }
    active = active.filter((one) => one.member);
    before.set(cloth);
    before.set(goal, size);
  }
  /**
   * Lead the clear pose and the surfaces after the solved pose at `cloth`, which stays.
   * Whatever stops them joins the constraints of the next solve without a load. Return
   * the share of the way that they took.
   */
  function follow(): number {
    solution.set(cloth);
    for (let i: number = 0; i < size; ++i) travel[i] = solution[i]! - clear[i]!;
    for (let i: number = 0; i < goal.length; ++i)
      solidTravel[i] = goal[i]! - solid[i]!;
    cloth.set(clear);
    const { share, pairs } = contacts.impacts(known);
    for (const pair of pairs) constrain(pair);
    if (share === 1) {
      clear.set(solution);
      solid.set(goal);
    } else {
      for (let i: number = 0; i < size; ++i) clear[i]! += share * travel[i]!;
      for (let i: number = 0; i < goal.length; ++i)
        solid[i]! += share * solidTravel[i]!;
    }
    // The constraints fit the clear pose, and the next solve goes on from the solved one.
    cloth.set(clear);
    for (const one of active) linearize(one);
    cloth.set(solution);
    return share;
  }
  /** Bring the surfaces to their goal beside the resting clear pose. Return whether they stand there. */
  function arrive(): boolean {
    let far: number = 0;
    for (let i: number = 0; i < goal.length; ++i) {
      solidTravel[i] = goal[i]! - solid[i]!;
      far = Math.max(far, Math.abs(solidTravel[i]!));
    }
    if (far >= activation) return false;
    travel.fill(0);
    cloth.set(clear);
    const free: boolean = contacts.impacts(() => true).share === 1;
    if (free) {
      solid.set(goal);
      for (const one of active) linearize(one);
    }
    cloth.set(solution);
    return free;
  }
  type Solve = ReturnType<typeof prepareGarmentRelaxation>["solve"];
  const solve: Solve = (terms, settles, steps) => {
    const progress = {
      iterations: 0,
      speed: 0,
      share: 0,
      linear: null as number | null,
    };
    const finish = (done: boolean): ReturnType<Solve> => {
      cloth.set(clear);
      return { done, ...progress };
    };

    before.set(contacts.positions);
    clear.set(cloth);
    places.clear();
    for (const one of active) {
      one.kept = false;
      one.eased = false;
      one.settled = false;
      const place: number = one.vertices[0] * total + one.vertices[2];
      const list: IConstraint[] | undefined = places.get(place);
      if (list) list.push(one);
      else places.set(place, [one]);
      linearize(one);
    }
    /** Whether the surfaces stand at their goal. */
    let arrived: boolean = goal.every((at, i) => at === solid[i]);
    while (progress.iterations < steps) {
      ++progress.iterations;
      if (!increment.force(terms, force)) return finish(false);
      for (let i: number = 0; i < size; ++i) force[i] = -force[i]!;
      stiffen(terms);
      const { linear, balanced } = balance();
      progress.linear = linear;
      if (linear === null) return finish(false);
      let sum: number = 0;
      for (let i: number = 0; i < size; ++i)
        sum += direction[i]! * direction[i]!;
      progress.speed = Math.sqrt(sum / movable) / interval;

      const energy: number | null = store(terms);
      if (energy === null) return finish(false);
      pose.set(cloth);
      let part: number = 1;
      let first: number | null = null;
      // The way descends, so a small enough part of it does not raise the energy.
      for (;; part /= 2) {
        for (let i: number = 0; i < size; ++i)
          cloth[i] = pose[i]! + part * direction[i]!;
        const after: number | null = store(terms);
        if (after === null) continue;
        if (after <= energy) break;
        if (after - energy > ENERGY_ERROR * energy) continue;
        if (first === null) {
          const last: Float64Array = cloth.slice();
          cloth.set(pose);
          first = incline(terms);
          cloth.set(last);
        }
        const slope: number | null = incline(terms);
        if (
          first !== null &&
          slope !== null &&
          slope <= (2 * FLATNESS -
          1) * first
        )
          break;
      }
      if (part < 1) {
        // A shortened step has not met these constraints, so their loads say nothing yet.
        for (const one of active) one.multiplier = one.prior;
        continue;
      }
      ease();
      release();
      progress.share = follow();
      arrived ||= progress.share === 1 || arrive();
      if (arrived && settles(pose, solution, balanced) &&
          (progress.share === 1 ||
            settles(solution, clear, balanced))) return finish(true);
    }
    return finish(false);
  };
  return {
    goal,
    loads: () => active.filter((one) => one.multiplier > 0),
    solve,
  };
}

/**
 * Rounds on one factor before the tangent is worth another. The next solve goes on from
 * the loads they reached, and no step ends on unfinished ones, so this bounds cost only.
 * Measured on trousers in a squat, a new solve costs about as much as these rounds, and
 * half of them left four layers between the thighs unbalanced for a thousand solves.
 */
const ROUNDS: number = 100;

/**
 * Tolerance of an open pair's distance, relative to its way and to the contact range, which is
 * the scale of the distances.
 *
 * @reference Boyd, Parikh, Chu, Peleato and Eckstein, "Distributed Optimization and
 *   Statistical Learning via the Alternating Direction Method of Multipliers" (2011),
 *   section 3.3.1: a reasonable relative tolerance.
 */
const RELATIVE: number = 1e-3;

/**
 * Relative error of a computed energy. Near the minimum a way gains less energy than the
 * sum rounds away, while its slope still tells.
 *
 * @reference Hager and Zhang, "A New Conjugate Gradient Method with Guaranteed Descent and
 *   an Efficient Line Search" (2005), section 4: `eps` of CG_DESCENT.
 */
const ENERGY_ERROR: number = 1e-6;

/**
 * Share of the first slope that a way may end with against it.
 *
 * @reference Hager and Zhang, "A New Conjugate Gradient Method with Guaranteed Descent and
 *   an Efficient Line Search" (2005), section 4: `delta` of CG_DESCENT.
 */
const FLATNESS: number = 0.1;

/** One pair held apart by a linear constraint on its distance to contact range. */
interface IConstraint extends IGarmentLoad {
  readonly offset: number;
  readonly parallel: number;
  multiplier: number;
  /** False for a pair that left the constraints. */
  member: boolean;
  /** Whether the pair came back after it had left, and so stays until the step ends. */
  kept: boolean;
  /** False for nearly parallel edges, whose normal turns at any motion. Their end points still have pairs. */
  steady: boolean;
  /** Whether the pair carries nothing and lies apart at the start of a solve. */
  open: boolean;
  /** Whether the pair has lost its load in this step. */
  eased: boolean;
  /** Whether it pressed again after that, and so keeps the cloth's stiffness until the step ends. */
  settled: boolean;
  /** Force that opens the pair by a metre while the other vertices rest, times the squared interval. */
  firm: number;
  /** Penalty per metre, times the squared interval. */
  stiffness: number;
  /** Load before the last solve, which a shortened step returns to. */
  prior: number;
  /** Constant of the distance's linear form. */
  constant: number;
  /** Distance at the start of a solve, at its last round, and the one that round aimed at. */
  start: number;
  value: number;
  aim: number;
  /** Distance and load per stiffness that the next round aims at. */
  slack: number;
  next: number;
}

/** Invert each symmetric positive definite 3 by 3 block of a free particle. */
function invert(
  blocks: Float64Array,
  inverses: Float64Array,
  still: Uint8Array,
): void {
  for (let v: number = 0; v < still.length; ++v) {
    if (still[v]) continue;
    const at: number = 9 * v;
    const a: number = blocks[at]!;
    const b: number = blocks[at + 3]!;
    const c: number = blocks[at + 6]!;
    const d: number = blocks[at + 4]!;
    const e: number = blocks[at + 7]!;
    const f: number = blocks[at + 8]!;
    const x: number = d * f - e * e;
    const y: number = c * e - b * f;
    const z: number = b * e - c * d;
    const determinant: number = a * x + b * y + c * z;
    const xy: number = y / determinant;
    const xz: number = z / determinant;
    const yz: number = (b * c - a * e) / determinant;
    inverses[at] = x / determinant;
    inverses[at + 1] = xy;
    inverses[at + 2] = xz;
    inverses[at + 3] = xy;
    inverses[at + 4] = (a * f - c * c) / determinant;
    inverses[at + 5] = yz;
    inverses[at + 6] = xz;
    inverses[at + 7] = yz;
    inverses[at + 8] = (a * d - b * b) / determinant;
  }
}
