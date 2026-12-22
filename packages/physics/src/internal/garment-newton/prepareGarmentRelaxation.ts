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
 * Rounds on one factor before the tangent is worth another. The next solve goes on from
 * the loads they reached, and no step ends on unfinished ones, so this bounds cost only.
 */
const ROUNDS: number = 50;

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
  /** Force that opens the pair by a metre while the other vertices rest, times the squared interval. */
  stiffness: number;
  /** Way of each vertex that opens the pair by a metre at the least energy. */
  readonly way: Float64Array;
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

/**
 * Let a cloth travel far through one implicit Euler step while contacts stop it.
 *
 * libuipc 60ff5bae (Apache-2.0), `src/backends/cuda/engine/advance_al.cu`, with
 * `active_set_system/global_active_set_manager.cu`, `al_active_set_math.h` and
 * `engine/al_progress.h`, tested by `apps/tests/backends/cuda/al_active_set_math.cu`.
 * A barrier cuts the step of the whole cloth at its first contact. Here the solved
 * pose may cross a surface. A second pose follows it only as far as the continuous
 * check admits, and each pair that stops it joins the solve as a linear constraint
 * on its distance. Only that second pose leaves the step.
 *
 * Surfaces that move have a goal. The solved pose meets them there, and they travel
 * beside the second pose by the same share. The pairs and their forces outlive a
 * step, as the source's active set does, so the next one starts from them.
 *
 * Differences from the source:
 *
 * - The linear system is solved directly, and one factor serves all pairs of a solve:
 *   the alternating direction method of multipliers of Boyd et al., "Distributed
 *   Optimization and Statistical Learning via the Alternating Direction Method of
 *   Multipliers" (2011), section 3, moves the loads between them.
 * - A pair is as stiff as the cloth itself against opening it, read from the tangent's
 *   diagonal blocks. The source weighs it by a chosen multiple of its mass.
 * - Between two solves the pose gives way to new pairs at once, one after the other
 *   along the ways that cost the least energy. A solve then meets a whole surface and
 *   not its first corner.
 * - The caller says how exact a step has to be. The source bounds a speed. A buckled
 *   cloth has many folds of nearly the same energy and creeps between them for hundreds
 *   of solves, which that bound waits for. No solve raises the energy, so the implicit
 *   step stays stable wherever it ends, and the fold goes on in the next one.
 * - A pair without load leaves once it is farther away than the last solve moved its
 *   vertices beside each other. One that comes back stays, so the pairs cannot take
 *   turns.
 */
export function prepareGarmentRelaxation(props: {
  increment: ReturnType<typeof prepareGarmentIncrement>;
  system: ReturnType<typeof prepareGarmentSystem>;
  contacts: IGarmentContacts;
  potential: Fabric.IPotential;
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
   * @param settles Whether the clear pose may end the step, given the pose before the
   *   last solve, the clear pose after it, and whether the pairs of that solve shared
   *   their loads. Asked once the whole way is taken.
   * @param steps Maximum Newton steps.
   */
  solve: (
    terms: readonly IGarmentTerm[],
    settles: (from: Float64Array, to: Float64Array, balanced: boolean) => boolean,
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
  const { increment, system, contacts, potential, still, activation, interval } = props;
  const { resolution, blur } = potential;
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
      differentiateGarmentPair(one.edges, type, vectors, gradient, null, scratch));
    const [u, w, v] = one.edges ? garmentPairBasis.edges : garmentPairBasis.point;
    one.constant = distance - one.offset - activation;
    for (let i: number = 0; i < 4; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const slope: number = (u![i]! * gradient[k]! + w![i]! * gradient[3 + k]! +
          v![i]! * gradient[6 + k]!) / (2 * distance);
        one.slope[3 * i + k] = slope;
        const at: number = 3 * one.vertices[i]! + k;
        one.constant += slope * ((at < size ? 0 : goal[at - size]!) - contacts.positions[at]!);
      }
  }
  /** Take how the current tangent answers a push along the pair's slope. */
  function weigh(one: IConstraint): void {
    let sum: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const v: number = one.vertices[i]!;
      if (v >= count || still[v]) continue;
      for (let a: number = 0; a < 3; ++a) {
        let way: number = 0;
        for (let b: number = 0; b < 3; ++b) way += compliances[9 * v + 3 * a + b]! * one.slope[3 * i + b]!;
        one.way[3 * i + a] = way;
        sum += way * one.slope[3 * i + a]!;
      }
    }
    one.stiffness = 1 / sum;
    for (let i: number = 0; i < 12; ++i) one.way[i]! /= sum;
  }
  /** The part of the pair's linear form that a cloth pose or way adds. */
  function apply({ vertices, slope }: IConstraint, xyz: Float64Array): number {
    let sum: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      const at: number = 3 * vertices[i]!;
      if (at < size) sum += slope[3 * i]! * xyz[at]! + slope[3 * i + 1]! * xyz[at + 1]! + slope[3 * i + 2]! * xyz[at + 2]!;
    }
    return sum;
  }
  /** Add a push along the pair's slope to a force on the cloth. */
  function press({ vertices, slope }: IConstraint, push: number, xyz: Float64Array): void {
    for (let i: number = 0; i < 4; ++i) {
      const at: number = 3 * vertices[i]!;
      if (at >= size || still[vertices[i]!]) continue;
      for (let k: number = 0; k < 3; ++k) xyz[at + k]! += push * slope[3 * i + k]!;
    }
  }
  /** Assemble the tangent of the step and of its pairs. */
  function stiffen(terms: readonly IGarmentTerm[]): void {
    system.clear();
    increment.stiffen(terms, true);
    system.readDiagonal(blocks);
    invert(blocks, compliances, still);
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
              block[3 * a + b] = one.stiffness * one.slope[3 * i + a]! * one.slope[3 * j + b]!;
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
      if (one.steady) sum += one.stiffness / 2 * (one.constant + apply(one, cloth) - one.aim) ** 2;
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
      one.start = one.constant + apply(one, cloth);
      one.next = Math.max(one.start, one.multiplier / one.stiffness);
      one.slack = one.next - one.multiplier / one.stiffness;
    }
    for (let round: number = 0; round < ROUNDS; ++round) {
      direction.set(force);
      for (const one of active) {
        one.aim = one.next;
        if (one.steady) press(one, one.stiffness * (one.aim - one.start), direction);
      }
      if (round === 0) {
        linear = system.solve(direction);
        if (linear === null) return { linear, balanced: false };
      } else system.reuseSolve(direction);
      let balanced: boolean = true;
      for (const one of active) {
        if (!one.steady) continue;
        const { stiffness, slack } = one;
        one.value = one.start + apply(one, direction);
        const load: number = one.multiplier / stiffness;
        one.multiplier = Math.max(0, load - one.value) * stiffness;
        one.slack = Math.max(0, one.value - load);
        one.next = one.slack + one.multiplier / stiffness;
        if (balanced && stiffness / 2 * ((one.value - one.slack) ** 2 + (one.slack - slack) ** 2) >
            square * finest(one)) balanced = false;
      }
      if (balanced) return { linear, balanced };
    }
    return { linear, balanced: false };
  }
  /** Energy that a pair may leave open. */
  function finest({ vertices }: IConstraint): number {
    let least: number = Infinity;
    for (const v of vertices) if (v < count && !still[v]) least = Math.min(least, resolution[v]!);
    return least;
  }

  const places: Map<number, IConstraint[]> = new Map();
  const find = (edges: boolean, a: number, b: number, c: number, d: number): IConstraint | undefined =>
    places.get(a * total + c)?.find((one) =>
      one.edges === edges && one.vertices[1] === b && one.vertices[3] === d);
  const known = (edges: boolean, a: number, b: number, c: number, d: number): boolean =>
    find(edges, a, b, c, d)?.member ?? false;
  function constrain({ edges, vertices, offset, parallel }: IGarmentImpact): void {
    const old: IConstraint | undefined = find(edges, ...vertices);
    if (old) {
      old.member = true;
      old.kept = true;
      active.push(old);
      return;
    }
    const one: IConstraint = {
      edges, vertices, offset, parallel, multiplier: 0, member: true, kept: false, steady: true,
      slope: new Float64Array(12), way: new Float64Array(12), stiffness: 0,
      constant: 0, start: 0, value: 0, aim: 0, slack: 0, next: 0,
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
  /** Move the pose at `cloth` out of the constraints that it crosses, one after the other. */
  function project(): void {
    for (let last: number = Infinity; ;) {
      let deepest: number = 0;
      for (const one of active) {
        const depth: number = -one.constant - apply(one, cloth);
        if (depth <= blur) continue;
        deepest = Math.max(deepest, depth);
        for (let i: number = 0; i < 4; ++i) {
          const at: number = 3 * one.vertices[i]!;
          if (at >= size) continue;
          for (let k: number = 0; k < 3; ++k) cloth[at + k]! += depth * one.way[3 * i + k]!;
        }
      }
      // Pairs that cannot all open at once stop falling here. The next solve weighs them.
      if (deepest === 0 || deepest >= last) return;
      last = deepest;
    }
  }
  /**
   * Lead the clear pose and the surfaces after the solved pose at `cloth`. Whatever
   * stops them joins the constraints, and the pose gives way to it at once. Return the
   * share of the way that they took.
   */
  function follow(): number {
    solution.set(cloth);
    pose.set(cloth);
    for (let left: number = 1; ;) {
      for (let i: number = 0; i < size; ++i) travel[i] = pose[i]! - clear[i]!;
      for (let i: number = 0; i < goal.length; ++i) solidTravel[i] = goal[i]! - solid[i]!;
      cloth.set(clear);
      const { share, pairs } = contacts.impacts(known);
      for (const pair of pairs) constrain(pair);
      for (let i: number = 0; i < size; ++i) clear[i]! += share * travel[i]!;
      for (let i: number = 0; i < goal.length; ++i) solid[i]! += share * solidTravel[i]!;
      left *= 1 - share;
      cloth.set(clear);
      for (const one of active) {
        linearize(one);
        weigh(one);
      }
      if (left === 0 || pairs.length === 0) return 1 - left;
      // From the solution again, as the constraints now fit the nearer pose.
      cloth.set(solution);
      project();
      pose.set(cloth);
    }
  }
  type Solve = ReturnType<typeof prepareGarmentRelaxation>["solve"];
  const solve: Solve = (terms, settles, steps) => {
    const progress = { iterations: 0, speed: 0, share: 0, linear: null as number | null };
    const finish = (done: boolean): ReturnType<Solve> => {
      cloth.set(clear);
      return { done, ...progress };
    };

    before.set(contacts.positions);
    clear.set(cloth);
    places.clear();
    for (const one of active) {
      one.kept = false;
      const place: number = one.vertices[0] * total + one.vertices[2];
      const list: IConstraint[] | undefined = places.get(place);
      if (list) list.push(one);
      else places.set(place, [one]);
      linearize(one);
    }
    while (progress.iterations < steps) {
      ++progress.iterations;
      if (!increment.force(terms, force)) return finish(false);
      for (let i: number = 0; i < size; ++i) force[i] = -force[i]!;
      stiffen(terms);
      const { linear, balanced } = balance();
      progress.linear = linear;
      if (linear === null) return finish(false);
      let sum: number = 0;
      for (let i: number = 0; i < size; ++i) sum += direction[i]! * direction[i]!;
      progress.speed = Math.sqrt(sum / movable) / interval;

      const energy: number | null = store(terms);
      if (energy === null) return finish(false);
      pose.set(cloth);
      let part: number = 1;
      // The way descends, so a small enough part of it does not raise the energy.
      for (; ; part /= 2) {
        for (let i: number = 0; i < size; ++i) cloth[i] = pose[i]! + part * direction[i]!;
        const after: number | null = store(terms);
        if (after !== null && after <= energy) break;
      }
      // A shortened step has not met these constraints yet.
      if (part < 1) continue;
      release();
      const from: Float64Array = pose.slice();
      progress.share = follow();
      if (progress.share === 1 && settles(from, clear, balanced)) return finish(true);
      cloth.set(pose);
    }
    return finish(false);
  };
  return { goal, loads: () => active.filter((one) => one.multiplier > 0), solve };
}

/** Invert each symmetric positive definite 3 by 3 block of a free particle. */
function invert(blocks: Float64Array, inverses: Float64Array, still: Uint8Array): void {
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
