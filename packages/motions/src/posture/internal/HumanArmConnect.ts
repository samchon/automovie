import { HUMAN_RANDOM_SEEDS_DEFAULT_SEED } from "../../internal/deterministic-sampling/HUMAN_RANDOM_SEEDS_DEFAULT_SEED";
import {
  prepareHumanArmPathCallLimit,
} from "../../internal/arm-trajectory/solver/prepareHumanArmPathCallLimit";
import {
  prepareSmoothHumanArmPath,
} from "../../internal/arm-trajectory/solver/prepareSmoothHumanArmPath";
import type {
  IHumanArmPathSmoothingSpace,
} from "../../internal/arm-trajectory/solver/IHumanArmPathSmoothingSpace";
import type { IHumanMersenneTwisterDrawn } from "../../internal/arm-trajectory/solver/IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "../../internal/arm-trajectory/solver/IHumanMersenneTwisterState";
import type { IHumanRandomSeedsState } from "../../internal/deterministic-sampling/IHumanRandomSeedsState";
import { createHumanRandomSeeds } from "../../internal/deterministic-sampling/createHumanRandomSeeds";
import { humanMersenneTwisterCreate } from "../../internal/arm-trajectory/solver/humanMersenneTwisterCreate";
import { humanMersenneTwisterUniform01 } from "../../internal/arm-trajectory/solver/humanMersenneTwisterUniform01";
import { nextHumanRandomSeed } from "../../internal/deterministic-sampling/nextHumanRandomSeed";
import { prepareHumanMersenneTwisterUniformReal } from "../../internal/arm-trajectory/solver/prepareHumanMersenneTwisterUniformReal";

/*
 * A valid path between two configurations of a time-indexed joint space:
 * EXOTica's time-indexed RRT-Connect (`OMPLTimeIndexedRRTConnect`,
 * github.com/ipab-slmc/exotica
 * exotations/solvers/exotica_time_indexed_rrt_connect_solver/src/time_indexed_rrt_connect.cpp
 * and
 * include/exotica_time_indexed_rrt_connect_solver/time_indexed_rrt_connect.h at
 * commit cb0124423e7e22c0018a6ff8d5bfb0b5feee7f97, BSD-3-Clause, Copyright (c)
 * 2018, University of Edinburgh), itself OMPL's RRT-Connect
 * (`ompl::geometric::RRTConnect`, github.com/ompl/ompl
 * src/ompl/geometric/planners/rrt/src/RRTConnect.cpp at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.; Kuffner and LaValle 2000, ICRA) over a compound space of
 * the joint coordinates and a time coordinate: the start tree reaches only
 * forward in time and the goal tree only backward (`reverseTimeDistance`,
 * `forwardTimeDistance`, `correctTime`); the trees swap each iteration, the one
 * grown toward a uniform sample, the other connected toward the state it added.
 * The space is OMPL's `CompoundStateSpace` of a `RealVectorStateSpace` and a
 * `TimeStateSpace`, each weighted 1: its distance the sum of the joint
 * coordinates' Euclidean distance in radians and the time's in seconds, a
 * tree's step EXOTica's default range (`RANGE`), and a motion checked by
 * `DiscreteMotionValidator::checkMotion`, the end state first, then the
 * midpoints of a queue of intervals, at a hundredth of each component's extent
 * (`longestValidSegmentFraction_`). The planner stops when OMPL's iteration
 * condition fires (`IterationTerminationCondition`, its count `ITERATIONS`),
 * asked as OMPL's planner asks it; its draws are OMPL's generators'
 * (`HumanMersenneTwister`), each seeded by OMPL's seed generator
 * (`createHumanRandomSeeds`) from its engine's default first seed. The path found is
 * smoothed as EXOTica smooths it (`prepareSmoothHumanArmPath`).
 *
 * An invalid start is repaired as MoveIt's start-state adapter repairs it
 * (`FixStartStateCollision`, `repair`), and the path leaves the start for the
 * repaired state, as the adapter prefixes it.
 */
export namespace HumanArmConnect {
  /*
   * A pair of coordinates whose domain is a disc about the origin.
   */
  export interface IDisc {
    /*
     * The first coordinate's index.
     */
    x: number;

    /*
     * The second coordinate's index.
     */
    y: number;

    /*
     * The disc's radius, coordinate units.
     */
    radius: number;
  }

  /*
   * A query.
   */
  export interface IQuery<State = unknown> {
    /*
     * The configuration the path leaves, its time coordinate last.
     */
    start: readonly number[];

    /*
     * The configuration it reaches, its time coordinate last.
     */
    goal: readonly number[];

    /*
     * Each joint coordinate's least value (`RealVectorBounds::low`).
     */
    low: readonly number[];

    /*
     * Each joint coordinate's greatest value (`RealVectorBounds::high`).
     */
    high: readonly number[];

    /*
     * The coordinate pairs whose domain is a disc about the origin, sampled
     * within the disc rather than its bounding box.
     */
    discs: readonly IDisc[];

    /*
     * Whether a configuration is valid at the time it carries.
     */
    valid: (q: readonly number[]) => boolean;

    /*
     * The same validity read with the margin it leaves, for conservative
     * advancement along a motion (`prepareHumanArmMotionDisplacement`). Absent, every state of
     * a motion is read.
     */
    reading?: IReading<State>;

    /*
     * The seconds one unit of the time coordinate spans.
     */
    scale: number;

    /*
     * Each joint coordinate's velocity limit, coordinate units per second
     * (`GetVelocityLimits`).
     */
    velocities: readonly number[];
  }

  /*
   * A configuration's validity with the margin it leaves.
   */
  export interface IReading<State> {
    /*
     * Null where the configuration is invalid, exactly where the query's `valid`
     * is false; otherwise whether another configuration is valid by this reading
     * alone, true only where it is (false asks for its own reading).
     */
    cover: (q: readonly number[]) => Cover<State> | null;

    /*
     * What a reading of another compares of a configuration.
     */
    state: (q: readonly number[]) => State;
  }

  /*
   * Whether a configuration is valid by a reading of another alone.
   */
  export type Cover<State> = (other: State) => boolean;

  /*
   * The path from the start to the goal.
   * Parameter query: The query.
   * Returns: The path's states from the start to the goal, or `null` when the
   * goal is invalid, the start is invalid and no draw repairs it, or the
   * trees did not meet before the iteration condition fired.
   */
  export function connect<State>(query: IQuery<State>): number[][] | null {
    const space: ISpace = prepareSpace(query);
    const grow: ReturnType<typeof prepareGrow> = prepareGrow(space);

    // Each generator draws its own local seed from OMPL's seed generator,
    // in the order a MoveIt request creates them: the simplifier with the
    // planning context, the start repair before planning, the planner's
    // sampler when it solves (`RNG::RNG`, `RNGSeedGenerator::nextSeed`).
    const seeds: IHumanRandomSeedsState = createHumanRandomSeeds(
      HUMAN_RANDOM_SEEDS_DEFAULT_SEED,
    );
    const first: ReturnType<typeof nextHumanRandomSeed> =
      nextHumanRandomSeed(seeds);
    const second: ReturnType<typeof nextHumanRandomSeed> =
      nextHumanRandomSeed(first.state);
    const third: ReturnType<typeof nextHumanRandomSeed> =
      nextHumanRandomSeed(second.state);
    const simplifying: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
      first.value,
    );
    const repairing: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
      second.value,
    );
    let sampling: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
      third.value,
    );
    const fired: ReturnType<typeof prepareHumanArmPathCallLimit> =
      prepareHumanArmPathCallLimit(ITERATIONS);
    const smooth: ReturnType<typeof prepareSmoothHumanArmPath> =
      prepareSmoothHumanArmPath(space, fired);
    let calls: number = 0;
    if (!query.valid(query.goal)) return null;
    const repaired: boolean = !query.valid(query.start);
    const root: number[] | null = repaired
      ? repair(query, repairing)
      : [...query.start];
    if (root === null) return null;

    const start: ITree = { nodes: [{ q: root, parent: -1 }], forward: true };
    const goal: ITree = { nodes: [], forward: false };
    let startTree: boolean = true;
    while (!fired(++calls)) {
      const tree: ITree = startTree ? start : goal;
      startTree = !startTree;
      const other: ITree = startTree ? start : goal;

      // The goal state joins its tree at the first iteration, a valid goal
      // sampled without asking the condition (`PlannerInputStates::nextGoal`).
      if (goal.nodes.length === 0)
        goal.nodes.push({ q: [...query.goal], parent: -1 });

      // Grow toward a uniform sample, then connect the other tree toward the
      // state added.
      const drawn: ISampled = space.sample(sampling);
      sampling = drawn.state;
      const sample: number[] = drawn.sample;
      const grown: IGrowth = grow(tree, sample, false);
      if (grown.node === undefined) continue;
      tree.nodes.push(grown.node);
      const target: number[] = [...grown.node.q];
      let connected: IGrowth = { state: "advanced" };
      while (!fired(++calls) && connected.state === "advanced") {
        connected = grow(other, target, true);
        if (connected.node !== undefined) other.nodes.push(connected.node);
      }
      if (connected.state !== "reached") continue;

      // The path: the start tree's branch, then the goal tree's, the joined
      // state once (the reaching tree's own copy dropped).
      const startEnd: number = start.nodes.length - 1;
      const goalEnd: number = goal.nodes.length - 1;
      const before: number = start.nodes[startEnd]!.parent;
      const path: number[][] = smooth(
        [
          ...branch(start, before >= 0 ? before : startEnd).reverse(),
          ...branch(goal, before >= 0 ? goalEnd : goal.nodes[goalEnd]!.parent),
        ],
        simplifying,
        calls,
      );
      return repaired ? [[...query.start], ...path] : path;
    }
    return null;
  }

  /*
   * The configuration a ratio of the way from one to another
   * (`StateSpace::interpolate`, component by component).
   * Parameter a: The configuration at 0.
   * Parameter b: The configuration at 1.
   * Returns: The reader of the configuration.
   */
  export function prepareLerp(
    a: readonly number[],
    b: readonly number[],
  ): (u: number) => number[] {
    return (u: number): number[] =>
      a.map((v: number, i: number): number => v + (b[i]! - v) * u);
  }

  /*
   * A seeded sequence of numbers in [0, 1) (mulberry32), kept for its caller
   * outside the planner (`floor/sleep.ts`).
   * Parameter seed: The seed.
   * Returns: The reader of the sequence's number at its place, from zero.
   */
  export function prepareGenerator(seed: number): (place: number) => number {
    const first: number = seed >>> 0;
    return (place: number): number => {
      const s: number = (first + Math.imul(place + 1, 0x6d2b79f5)) >>> 0;
      const once: number = Math.imul(s ^ (s >>> 15), s | 1);
      const twice: number =
        once ^ (once + Math.imul(once ^ (once >>> 7), once | 61));
      return ((twice ^ (twice >>> 14)) >>> 0) / 4294967296;
    };
  }

  /*
   * OMPL's compound space of the query: its metric, its uniform sampler, its
   * motion validator and a tree's step.
   */
  function prepareSpace<State>(query: IQuery<State>): ISpace {
    const dims: number = query.low.length;
    // What each coordinate draws of a sample: a disc's first coordinate both,
    // its second none, every other its own uniform draw, prepared once here.
    const draws: IDraw[] = query.low.map(
      (low: number, i: number): IDraw => ({
        real: prepareHumanMersenneTwisterUniformReal(low, query.high[i]!),
      }),
    );
    for (const disc of query.discs) {
      draws[disc.x] = { disc };
      draws[disc.y] = { disc };
    }
    const time: [number, number] = [query.start[dims]!, query.goal[dims]!];
    // The uniform draw of the time, fixed with the space.
    const clock: (
      state: IHumanMersenneTwisterState,
    ) => IHumanMersenneTwisterDrawn = prepareHumanMersenneTwisterUniformReal(
      time[0],
      time[1],
    );
    const joints: number = Math.hypot(
      ...query.low.map(
        (low: number, i: number): number => query.high[i]! - low,
      ),
    );
    const span: number = time[1] - time[0];
    const distance: Metric = (
      a: readonly number[],
      b: readonly number[],
    ): number =>
      RADIANS *
        Math.hypot(
          ...a.slice(0, dims).map((v: number, i: number): number => v - b[i]!),
        ) +
      query.scale * Math.abs(a[dims]! - b[dims]!);

    // `CompoundStateSpace::validSegmentCount`: the larger of the components'
    // counts, each its distance over a hundredth of its extent.
    const segments: Metric = (
      a: readonly number[],
      b: readonly number[],
    ): number =>
      Math.max(
        Math.ceil(
          Math.hypot(
            ...a
              .slice(0, dims)
              .map((v: number, i: number): number => v - b[i]!),
          ) /
            (LONGEST_VALID * joints),
        ),
        Math.ceil(Math.abs(a[dims]! - b[dims]!) / (LONGEST_VALID * span)),
      );
    const reading: IReading<State> | undefined = query.reading;
    const checkMotion: Motion = (
      a: readonly number[],
      b: readonly number[],
    ): boolean => {
      if (reading === undefined) {
        if (!query.valid(b)) return false;
        const nd: number = segments(a, b);
        if (nd < 2) return true;
        const along: ReturnType<typeof prepareLerp> = prepareLerp(a, b);
        const queue: [number, number][] = [[1, nd - 1]];
        for (let next: number = 0; next < queue.length; ++next) {
          const [first, second]: [number, number] = queue[next]!;
          const mid: number = Math.floor((first + second) / 2);
          if (!query.valid(along(mid / nd))) return false;
          if (first < mid) queue.push([first, mid - 1]);
          if (second > mid) queue.push([mid + 1, second]);
        }
        return true;
      }

      // The same states in the same order, each interval carrying the
      // nearest states read on either side of it: a midpoint either of them
      // certifies by its margin (conservative advancement) is valid unread,
      // and the motion is valid exactly where every state is.
      const end: Cover<State> | null = reading.cover(b);
      if (end === null) return false;
      const nd: number = segments(a, b);
      if (nd < 2) return true;
      const along: ReturnType<typeof prepareLerp> = prepareLerp(a, b);
      const queue: IInterval<State>[] = [
        {
          first: 1,
          second: nd - 1,
          before: reading.cover(a) ?? undefined,
          from: 0,
          after: end,
          to: nd,
        },
      ];
      for (let next: number = 0; next < queue.length; ++next) {
        const { first, second, before, from, after, to }: IInterval<State> =
          queue[next]!;
        const mid: number = Math.floor((first + second) / 2);
        const q: number[] = along(mid / nd);
        const [near, far]: [
          Cover<State> | undefined,
          Cover<State> | undefined,
        ] = mid - from <= to - mid ? [before, after] : [after, before];
        // The state is made at the first comparison, where a neighbour has a
        // cover to compare it with.
        const state: State | undefined =
          near === undefined && far === undefined
            ? undefined
            : reading.state(q);
        let cover: Cover<State> | null | undefined;
        if (near?.(state!) !== true && far?.(state!) !== true) {
          cover = reading.cover(q);
          if (cover === null) return false;
        }
        if (first < mid)
          queue.push({
            first,
            second: mid - 1,
            before,
            from,
            after: cover ?? after,
            to: cover === undefined ? to : mid,
          });
        if (second > mid)
          queue.push({
            first: mid + 1,
            second,
            before: cover ?? before,
            from: cover === undefined ? from : mid,
            after,
            to,
          });
      }
      return true;
    };
    return {
      distance,
      interpolate: prepareLerp,
      checkMotion,
      valid:
        reading === undefined
          ? query.valid
          : (q: readonly number[]): boolean => reading.cover(q) !== null,
      // `sampleUniform` within the space's own bounds: a disc's pair
      // uniformly within the disc (r = R sqrt(u), theta = 2 pi v), every other
      // coordinate within its range, then the time.
      sample: (rng: IHumanMersenneTwisterState): ISampled => {
        const q: number[] = new Array<number>(dims + 1).fill(0);
        let state: IHumanMersenneTwisterState = rng;
        for (let i: number = 0; i < dims; ++i) {
          const { disc, real: draw }: IDraw = draws[i]!;
          if (disc === undefined) {
            const real: IHumanMersenneTwisterDrawn = draw!(state);
            q[i] = real.value;
            state = real.state;
          } else if (disc.x === i) {
            const radial: IHumanMersenneTwisterDrawn =
              humanMersenneTwisterUniform01(state);
            const turn: IHumanMersenneTwisterDrawn =
              humanMersenneTwisterUniform01(radial.state);
            state = turn.state;
            const r: number = disc.radius * Math.sqrt(radial.value);
            const theta: number = 2 * Math.PI * turn.value;
            q[disc.x] = r * Math.cos(theta);
            q[disc.y] = r * Math.sin(theta);
          }
        }
        const last: IHumanMersenneTwisterDrawn = clock(state);
        q[dims] = last.value;
        return { sample: q, state: last.state };
      },
      range: RANGE,
      time,
      dims,
      velocities: query.velocities.map(
        (v: number): number => v * query.scale,
      ),
    };
  }

  /*
   * EXOTica's `growTree`: the tree's nearest state that the time order admits,
   * the sample's time corrected (`correctTime`), a step of the tree's range
   * toward it, kept where its motion is valid.
   * Parameter space: The compound space.
   * Returns: The reader of what growing a tree gives, at the tree, the sample
   * and EXOTica's `reverse_check_`: while the other tree connects, a sample too
   * near in time is refused rather than moved.
   */
  function prepareGrow(
    space: ISpace,
  ): (tree: ITree, sample: readonly number[], check: boolean) => IGrowth {
    const [start, end]: [number, number] = space.time;
    return (
      tree: ITree,
      sample: readonly number[],
      check: boolean,
    ): IGrowth => {
      const t: number = sample[space.dims]!;
      // The nearest by the time-ordered distance: a state the time order
      // refuses is 1e10 away (`reverseTimeDistance`, `forwardTimeDistance`).
      let near: number = 0;
      let least: number = Infinity;
      tree.nodes.forEach(({ q }: INode, i: number): void => {
        const late: boolean = tree.forward
          ? q[space.dims]! > t
          : q[space.dims]! < t;
        const d: number = late ? REFUSED : space.distance(sample, q);
        if (d < least) {
          least = d;
          near = i;
        }
      });
      const from: readonly number[] = tree.nodes[near]!.q;
      const time: number = from[space.dims]!;

      // correctTime (time_indexed_rrt_connect.h): the least time between the
      // two states is the slowest coordinate's, its change over its velocity
      // limit; a sample nearer in time is moved to it, forward from the start
      // tree and backward from the goal tree, or refused while the other tree
      // connects; a time outside the query's is refused.
      let shortest: number = 0;
      for (let i: number = 0; i < space.dims; ++i)
        shortest = Math.max(
          shortest,
          Math.abs(sample[i]! - from[i]!) / space.velocities[i]!,
        );
      const changed: boolean = Math.abs(t - time) < shortest;
      if (changed && check) return { state: "trapped" };
      const corrected: number = changed
        ? time + (tree.forward ? shortest : -shortest)
        : t;
      if (corrected < start || corrected > end) return { state: "trapped" };
      const target: number[] = [...sample.slice(0, space.dims), corrected];
      const d: number = space.distance(from, target);
      const far: boolean = d > space.range;
      const state: number[] = far
        ? prepareLerp(from, target)(space.range / d)
        : target;
      const valid: boolean = tree.forward
        ? space.checkMotion(from, state)
        : space.valid(state) && space.checkMotion(state, from);
      if (!valid) return { state: "trapped" };
      return {
        state: changed || far ? "advanced" : "reached",
        node: { q: state, parent: near },
      };
    };
  }

  /*
   * A tree's states from one to its root.
   */
  function branch(tree: ITree, from: number): number[][] {
    const out: number[][] = [];
    for (let i: number = from; i >= 0; i = tree.nodes[i]!.parent)
      out.push(tree.nodes[i]!.q);
    return out;
  }

  /*
   * MoveIt's start repair (`FixStartStateCollision::adaptAndPlan`,
   * moveit/moveit
   * moveit_ros/planning/planning_request_adapter_plugins/src/fix_start_state_collision.cpp
   * lines 125-149 at commit f6a684f979ded4ac93c6c66a699d74b2c7d52864,
   * BSD-3-Clause, Copyright (c) 2012, Willow Garage, Inc.): each attempt walks
   * the joint coordinates in order, draws one uniformly within `JIGGLE` of its
   * range about its original value, clipped to the range
   * (`getVariableRandomPositionsNearBy`), keeps it in the state, and stops at
   * the first valid state; the time is kept.
   */
  function repair<State>(
    query: IQuery<State>,
    rng: IHumanMersenneTwisterState,
  ): number[] | null {
    const dims: number = query.low.length;
    const state: number[] = [...query.start];
    let drawing: IHumanMersenneTwisterState = rng;
    // Each coordinate's draw, within `JIGGLE` of its range about its start.
    const nearby: ((
      state: IHumanMersenneTwisterState,
    ) => IHumanMersenneTwisterDrawn)[] = query.low.map(
      (
        low: number,
        i: number,
      ): ((state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn) => {
        const reach: number = JIGGLE * (query.high[i]! - low);
        return prepareHumanMersenneTwisterUniformReal(
          Math.max(low, query.start[i]! - reach),
          Math.min(query.high[i]!, query.start[i]! + reach),
        );
      },
    );
    for (let c: number = 0; c < ATTEMPTS; ++c)
      for (let i: number = 0; i < dims; ++i) {
        const drawn: IHumanMersenneTwisterDrawn = nearby[i]!(drawing);
        state[i] = drawn.value;
        drawing = drawn.state;
        if (query.valid(state)) return state;
      }
    return null;
  }
  /*
   * The compound space as the planner reads it.
   */
  interface ISpace extends IHumanArmPathSmoothingSpace {
    /*
     * A uniform sample (`CompoundStateSampler::sampleUniform`).
     */
    sample: (rng: IHumanMersenneTwisterState) => ISampled;

    /*
     * Whether a state is valid (`StateValidityChecker::isValid`).
     */
    valid: (q: readonly number[]) => boolean;

    /*
     * A tree's step (`maxDistance_`).
     */
    range: number;

    /*
     * The time coordinate's bounds, the start's and the goal's.
     */
    time: [number, number];

    /*
     * The joint coordinates' count; the time coordinate's index.
     */
    dims: number;

    /*
     * Each joint coordinate's velocity limit, coordinate units per unit of the
     * time coordinate.
     */
    velocities: number[];
  }

  /*
   * A uniform sample and the generator advanced past its draws.
   */
  interface ISampled {
    sample: number[];
    state: IHumanMersenneTwisterState;
  }

  /*
   * What a coordinate draws of a uniform sample.
   */
  interface IDraw {
    /*
     * Its uniform draw within its range; none for a coordinate of a disc.
     */
    real?: (state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn;

    /*
     * The disc it is one of two coordinates of; none for a coordinate of its
     * own.
     */
    disc?: IDisc;
  }

  /*
   * An interval of a motion's states still to check, by index, and the
   * nearest states read on either side of it.
   */
  interface IInterval<State> {
    /*
     * Its first state.
     */
    first: number;

    /*
     * Its last state.
     */
    second: number;

    /*
     * The reading of the nearest state read before it, if any.
     */
    before: Cover<State> | undefined;

    /*
     * That state's index.
     */
    from: number;

    /*
     * The reading of the nearest state read after it.
     */
    after: Cover<State> | undefined;

    /*
     * That state's index.
     */
    to: number;
  }

  /*
   * A state of a tree.
   */
  interface INode {
    /*
     * The configuration.
     */
    q: number[];

    /*
     * Its parent's index; -1 at the tree's root.
     */
    parent: number;
  }

  /*
   * A tree.
   */
  interface ITree {
    /*
     * Its states.
     */
    nodes: INode[];

    /*
     * Whether the tree grows from the start, forward in time.
     */
    forward: boolean;
  }

  /*
   * What growing a tree did, and the state it adds.
   */
  interface IGrowth {
    /*
     * `REACHED`, `ADVANCED` or `TRAPPED`.
     */
    state: GrowState;

    /*
     * The added state; none when trapped.
     */
    node?: INode;
  }

  /*
   * A number of two states: a distance or a segment count.
   */
  type Metric = (a: readonly number[], b: readonly number[]) => number;

  /*
   * Whether the motion between two states is valid.
   */
  type Motion = (a: readonly number[], b: readonly number[]) => boolean;

  /*
   * EXOTica's and OMPL's `GrowState`.
   */
  type GrowState = "reached" | "advanced" | "trapped";
}

/*
 * A tree's step (`maxDistance_`): EXOTica's default `Range` "1"
 * (exotations/solvers/exotica_time_indexed_rrt_connect_solver/init/time_indexed_rrt_connect.in
 * at the same commit), which the solver sets before the planner's setup
 * (time_indexed_rrt_connect.cpp line 127), so OMPL's automatic range
 * (`SelfConfig::configurePlannerRange`) keeps it. The metric is EXOTica's,
 * joint radians plus time seconds.
 */
const RANGE: number = 1;

/*
 * A coordinate's unit in radians: the arms' coordinates are near a degree.
 */
const RADIANS: number = Math.PI / 180;

/*
 * A motion's check spacing, a share of each component's extent: OMPL's
 * `longestValidSegmentFraction_` default (StateSpace.cpp line 93).
 */
const LONGEST_VALID: number = 0.01;

/*
 * The distance EXOTica gives a state the time order refuses.
 */
const REFUSED: number = 1e10;

/*
 * The iteration condition's count: OMPL's own deterministic test of a
 * time-indexed RRT bounds its planner by `IterationTerminationCondition
 * itc(1000)` (tests/geometric/spacetime/STRRTstar_test.cpp line 142 at the same
 * commit), the form MoveIt exposes as `termination_condition: Iteration[n]`
 * (moveit/moveit2 moveit_planners/ompl/ompl_interface/src/
 * model_based_planning_context.cpp lines 571-584 at commit
 * 8c99e523bc23149d24a61990c64d53c9c7d2905f, BSD-3-Clause).
 */
const ITERATIONS: number = 1000;

/*
 * How far a repaired start's coordinates may move, a share of each one's range:
 * MoveIt's `FixStartStateCollision` default `jiggle_fraction`.
 */
const JIGGLE: number = 0.02;

/*
 * The draws a start's repair tries: MoveIt's `FixStartStateCollision` default
 * `max_sampling_attempts`.
 */
const ATTEMPTS: number = 100;
