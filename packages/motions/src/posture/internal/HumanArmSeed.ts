import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_COORDINATE_RATES } from "./HUMAN_ARM_COORDINATE_RATES";
import { HumanArmConnect } from "./HumanArmConnect";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { HumanArmMotionBound } from "./HumanArmMotionBound";
import { HumanArmSeedHold } from "./HumanArmSeedHold";
import type { IHumanArmSeedSpace } from "./IHumanArmSeedSpace";
import { readHumanArmSeedPathAt } from "./readHumanArmSeedPathAt";
import { readHumanArmSeedSpace } from "./readHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "./splitHumanArmCoordinates";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryInvalid } from "./HumanArmTrajectoryInvalid";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";

/*
 * Hold poses solved by inverse kinematics, plus the initial path connecting
 * them. MoveIt's CHOMP adapter seeds its optimiser with a sampling planner
 * (`OptimizerAdapter::adaptAndPlan`, moveit/moveit, BSD-3-Clause,
 * 811328b1ba700f5d2dff69afc9737ac6cab66c9b). RRT-Connect reads valid poses
 * at their own times as in EXOTica's `TimeIndexedSamplingProblem::Update`.
 */
export namespace HumanArmSeed {
  /*
   * What the seed reads.
   */
  export interface IProblem extends IHumanArmTrajectoryContextProblem {
    /*
     * Each arm and its optional first inverse-kinematics seed.
     */
    arms: readonly (IHumanArmTrajectoryContextProblem["arms"][number] & {
      /*
       * The law's goal pose for the arm.
       */
      guess?: IAutoMovieMotionHumanArmClearance.IArm;
    })[];
  }

  /*
   * Each hold waypoint's arm coordinates, by its place among the context's
   * waypoints; absent at a waypoint that is no hold.
   */
  export type IHolds = readonly (number[][] | undefined)[];

  /*
   * Solve at each hold knot where an arm has a site. Carry the preceding
   * pose into the next solve, and reuse exact poses at existing knots during
   * refinement. A knot whose base and sites are the hold knot's before it
   * (a still hold) keeps that knot's pose unsolved: a hold instant is read
   * at its own waypoint alone (`HumanArmSeedInstant`, a still context), so
   * the pose admitted there is admitted here (`primitives/evaluation.md`,
   * reuse of a prepared pose for a hold whose base, goals and contacts are
   * fixed).
   * Parameter problem: The problem.
   * Parameter context: Its context.
   * Parameter from: A proposed trajectory's coordinates at these knots, by arm.
   * Parameter times: The seconds of the knots `fixed` is solved on, a subset of
   * these.
   * Parameter fixed: Hold poses already solved on those knots.
   * Returns: The hold poses.
   * When a hold waypoint has no feasible pose.
   */
  export function holds(
    problem: IProblem,
    context: HumanArmTrajectoryModel.IContext,
    from?: readonly (readonly (readonly number[])[])[],
    times: readonly number[] = [],
    fixed: IHolds = [],
  ): IHolds {
    const out: (number[][] | undefined)[] = [];
    let solved: number = 0;
    let previous: number[][] | undefined;
    for (let k: number = 1; k < context.n; ++k) {
      if (
        !HumanArmTrajectoryModel.inner(context, k) ||
        !context.sites.some(
          (
            sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[],
          ): boolean => sites[k] !== undefined,
        )
      ) {
        previous = undefined;
        continue;
      }
      const seconds: number = context.times[k]!;
      while (solved < times.length && times[solved]! < seconds) ++solved;
      const proposed: readonly (readonly number[])[] | undefined = from?.map(
        (arm: readonly (readonly number[])[]): readonly number[] => arm[k]!,
      );
      previous =
        (times[solved] === seconds ? fixed[solved] : undefined) ??
        (previous !== undefined && still(problem, k - 1, k)
          ? previous
          : HumanArmSeedHold(problem, context, k, previous, proposed));
      out[k] = previous;
    }
    return out;
  }

  /*
   * Build one seed through the fixed poses. Run the sampling planner once
   * for each reach, return or gap that contains free knots.
   * Parameter context: The context on the seed's knots.
   * Parameter pinned: The hold poses.
   * Parameter fine: The context on the finer frame grid.
   * Returns: Each arm's coordinates at every knot.
   */
  export function seed(
    context: HumanArmTrajectoryModel.IContext,
    pinned: IHolds,
    fine: HumanArmTrajectoryModel.IContext,
  ): number[][][] {
    const times: readonly number[] = context.times;
    const space: IHumanArmSeedSpace = readHumanArmSeedSpace(context);
    const last: number = context.n - 1;
    const knots: number[][][] = [context.rest];
    let previous: number = 0;
    for (let k: number = 1; k <= last; ++k) {
      const held: number[][] | undefined = pinned[k];
      if (held === undefined && k !== last) continue;
      const destination: number[][] = held ?? context.back;
      if (k - previous > 1) {
        // Search a return backwards from its fixed rest, as an approach to
        // the last hold. Search the other intervals in playback order.
        const back: boolean = k === last && held === undefined && previous > 0;
        const begin: number = times[back ? k : previous]!;
        const end: number = times[back ? previous : k]!;
        const start: number[][] = knots[previous]!;
        const route: number[][] = back
          ? path(space, fine, destination, start, begin, end, true)
          : path(
              space,
              fine,
              start,
              destination,
              begin,
              end,
              held !== undefined,
            );
        for (let j: number = previous + 1; j < k; ++j) {
          const share: number = (times[j]! - begin) / (end - begin);
          knots[j] = splitHumanArmCoordinates(
            readHumanArmSeedPathAt(route, share),
          );
        }
      }
      knots[k] = destination;
      previous = k;
    }
    return context.rest.map((_: number[], a: number): number[][] =>
      knots.map((pose: number[][]): number[] => [...pose[a]!]),
    );
  }

  /*
   * Read the first shared hold's feasibility without solving its trajectory.
   * Parameter problem: The problem.
   * Parameter context: Its context.
   * Parameter from: A proposed trajectory's coordinates at these knots, by arm.
   * Returns: The solved pose, or undefined if there is no shared hold.
   * When the first shared hold has no feasible pose.
   */
  export function held(
    problem: IProblem,
    context: HumanArmTrajectoryModel.IContext,
    from: readonly (readonly (readonly number[])[])[],
  ): number[][] | undefined {
    for (let k: number = 1; k < context.n; ++k)
      if (
        HumanArmTrajectoryModel.inner(context, k) &&
        context.sites.every(
          (
            sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[],
          ): boolean => sites[k] !== undefined,
        )
      )
        return HumanArmSeedHold(
          problem,
          context,
          k,
          undefined,
          from.map(
            (arm: readonly (readonly number[])[]): readonly number[] => arm[k]!,
          ),
        );
    return undefined;
  }
}

/*
 * Search in joint space and time. A state approaching a hold uses the
 * allowances at that frame, with task points enforced at the goal itself.
 * A motion's states are read with the margins their readings leave, and a
 * state the margin of a reading beside it covers is valid unread
 * (`HumanArmMotionBound`), so the search and its result are the ones every
 * state's reading gives. Where the sampler finds no path, TrajOpt's straight
 * line is its initial iterate (Schulman et al. 2014, IJRR 33:1251, section
 * VIII-A).
 */
function path(
  space: IHumanArmSeedSpace,
  scene: HumanArmTrajectoryModel.IContext,
  from: number[][],
  to: number[][],
  begin: number,
  end: number,
  hold: boolean,
): number[][] {
  const dims: number = from.length * HUMAN_ARM_DIMENSIONS;
  const start: number[] = [...from.flat(), 0];
  const goal: number[] = [...to.flat(), 1];
  const configuration = (q: readonly number[]): HumanArmMotionBound.IState => ({
    k: nearest(scene.times, begin + q[dims]! * (end - begin)),
    q: splitHumanArmCoordinates(q.slice(0, dims)),
    tasks: hold && q[dims]! >= 1,
  });

  // A motion's state is compared with the readings on both sides of it: its
  // chains are read once, for the last state compared.
  let compared: readonly number[] | undefined;
  let state: HumanArmMotionBound.IState | undefined;
  return (
    HumanArmConnect.connect({
      start,
      goal,
      low: space.low,
      high: space.high,
      discs: space.discs,
      valid: (q: readonly number[]): boolean =>
        HumanArmTrajectoryInvalid(
          scene,
          nearest(scene.times, begin + q[dims]! * (end - begin)),
          splitHumanArmCoordinates(q.slice(0, dims)),
          false,
          hold && q[dims]! >= 1,
        ).value <= HUMAN_ARM_TRAJECTORY_TOLERANCE,
      reading: (q: readonly number[]): HumanArmConnect.Cover | null => {
        const read: HumanArmMotionBound.IRead | null = HumanArmMotionBound.read(
          scene,
          configuration(q),
        );
        return read === null
          ? null
          : (other: readonly number[]): boolean => {
              if (other !== compared || state === undefined) {
                compared = other;
                state = configuration(other);
              }
              return HumanArmMotionBound.covers(scene, read, state);
            };
      },
      seconds: Math.abs(end - begin),
      velocities: from.flatMap(
        (): readonly number[] => HUMAN_ARM_COORDINATE_RATES,
      ),
    }) ?? [start, goal]
  );
}

/*
 * Whether hold knot `k` reads what hold knot `j` read: the same base and every
 * arm's same site. A share of a grasp's or a rest's depth also changes with
 * the second wherever an arm is off its site, so such a knot is never still.
 */
function still(problem: HumanArmSeed.IProblem, j: number, k: number): boolean {
  if (
    problem.share !== undefined &&
    problem.arms.some(
      (arm: HumanArmSeed.IProblem["arms"][number]): boolean =>
        arm.sites[k] === undefined,
    )
  )
    return false;
  return (
    same(problem.bases[j], problem.bases[k]) &&
    problem.arms.every((arm: HumanArmSeed.IProblem["arms"][number]): boolean =>
      same(arm.sites[j], arm.sites[k]),
    )
  );
}

/*
 * Structural equality of the plain records a base and a site are made of:
 * numbers by `Object.is`, arrays and typed arrays element by element, records
 * key by key; any other value, a function among them, only as itself.
 */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)
  )
    return false;
  if (ArrayBuffer.isView(a)) {
    const x: ArrayLike<unknown> = a as unknown as ArrayLike<unknown>;
    const y: ArrayLike<unknown> = b as unknown as ArrayLike<unknown>;
    if (x.length !== y.length) return false;
    for (let i: number = 0; i < x.length; ++i)
      if (!Object.is(x[i], y[i])) return false;
    return true;
  }
  if (
    !Array.isArray(a) &&
    Object.getPrototypeOf(a) !== Object.prototype &&
    Object.getPrototypeOf(a) !== null
  )
    return false;
  const keys: string[] = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(
    (key: string): boolean =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      same(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
  );
}

/*
 * Find the nearest frame to a sample on the ascending frame grid.
 */
function nearest(times: readonly number[], seconds: number): number {
  let low: number = 0;
  let high: number = times.length - 1;
  while (high - low > 1) {
    const middle: number = Math.floor((low + high) / 2);
    if (times[middle]! < seconds) low = middle;
    else high = middle;
  }
  return seconds - times[low]! <= times[high]! - seconds ? low : high;
}
