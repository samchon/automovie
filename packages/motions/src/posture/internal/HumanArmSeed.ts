import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_COORDINATE_RATES } from "../../internal/arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_DIMENSIONS } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_DIMENSIONS";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HumanArmConnect } from "./HumanArmConnect";
import type {
  IHumanArmMotionBoundWaypoint,
} from "../../internal/arm-trajectory/clearance/IHumanArmMotionBoundWaypoint";
import {
  prepareHumanArmMotionBoundWaypoints,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmMotionBoundWaypoints";
import {
  prepareHumanArmMotionBoundStates,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmMotionBoundStates";
import {
  prepareHumanArmMotionCoverage,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmMotionCoverage";
import type {
  IHumanArmMotionBoundState,
} from "../../internal/arm-trajectory/clearance/IHumanArmMotionBoundState";
import type {
  IHumanArmMotionBoundComparison,
} from "../../internal/arm-trajectory/clearance/IHumanArmMotionBoundComparison";
import type {
  IHumanArmMotionBoundRead,
} from "../../internal/arm-trajectory/clearance/IHumanArmMotionBoundRead";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmSeedSpace } from "./IHumanArmSeedSpace";
import type { IHumanArmTrajectoryContextProblem } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmSeedHold } from "./prepareHumanArmSeedHold";
import { prepareHumanArmSeedInstant } from "./prepareHumanArmSeedInstant";
import { prepareReadHumanArmSeedPathAt } from "./prepareReadHumanArmSeedPathAt";
import { readHumanArmSeedSpace } from "./readHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "../../internal/arm-trajectory/kinematics/splitHumanArmCoordinates";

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
   * Parameter times: The seconds of the knots `fixed` is solved on, a subset of
   * these.
   * Parameter fixed: Hold poses already solved on those knots.
   * Returns: The reader of the hold poses, at a proposed trajectory's
   * coordinates at these knots, by arm.
   * When a hold waypoint has no feasible pose.
   */
  export function prepareHolds(
    problem: IProblem,
    context: HumanArmTrajectoryModel.IContext,
    times: readonly number[] = [],
    fixed: IHolds = [],
  ): (from?: readonly (readonly (readonly number[])[])[]) => IHolds {
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(context);
    const still: ReturnType<typeof prepareStill> = prepareStill(problem);
    const sited: readonly boolean[] = context.times.map(
      (_: number, k: number): boolean =>
        inner(k) &&
        context.sites.some(
          (
            sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[],
          ): boolean => sites[k] !== undefined,
        ),
    );
    // How each waypoint holds: the pose already solved at its second, the one
    // of the waypoint before it where it reads nothing else, or its own solve.
    const holds: IHold[] = [];
    let solved: number = 0;
    let instant: ReturnType<typeof prepareHumanArmSeedInstant> | undefined;
    context.times.forEach((time: number, k: number): void => {
      if (!sited[k]) {
        holds.push({ kind: "none" });
        return;
      }
      while (solved < times.length && times[solved]! < time) ++solved;
      const pose: number[][] | undefined =
        times[solved] === time ? fixed[solved] : undefined;
      holds.push(
        pose !== undefined
          ? { kind: "fixed", pose }
          : sited[k - 1] === true && still(k - 1, k)
            ? { kind: "still" }
            : {
                kind: "solved",
                solve: prepareHumanArmSeedHold(
                  problem,
                  context,
                  k,
                  (instant ??= prepareHumanArmSeedInstant(problem)),
                ),
              },
      );
    });
    return (
      from?: readonly (readonly (readonly number[])[])[],
    ): IHolds => {
      const out: (number[][] | undefined)[] = [];
      holds.forEach((hold: IHold, k: number): void => {
        const previous: number[][] | undefined = out[k - 1];
        if (hold.kind === "fixed") out[k] = hold.pose;
        else if (hold.kind === "still") out[k] = previous;
        else if (hold.kind === "solved")
          out[k] = hold.solve(
            previous,
            from?.map(
              (arm: readonly (readonly number[])[]): readonly number[] =>
                arm[k]!,
            ),
          );
      });
      return out;
    };
  }

  /*
   * Build one seed through the fixed poses. Run the sampling planner once
   * for each reach, return or gap that contains free knots.
   * Parameter context: The context on the seed's knots.
   * Parameter fine: The context on the finer frame grid.
   * Returns: The reader of each arm's coordinates at every knot, at the hold
   * poses.
   */
  export function prepareSeed(
    context: HumanArmTrajectoryModel.IContext,
    fine: HumanArmTrajectoryModel.IContext,
  ): (pinned: IHolds) => number[][][] {
    const times: readonly number[] = context.times;
    const path: ReturnType<typeof preparePath> = preparePath(
      readHumanArmSeedSpace(context),
      fine,
    );
    const last: number = context.n - 1;
    return (pinned: IHolds): number[][][] => {
      const knots: number[][][] = [context.rest];
      let previous: number = 0;
      for (let k: number = 1; k <= last; ++k) {
        const held: number[][] | undefined = pinned[k];
        if (held === undefined && k !== last) continue;
        const destination: number[][] = held ?? context.back;
        if (k - previous > 1) {
          // Search a return backwards from its fixed rest, as an approach to
          // the last hold. Search the other intervals in playback order.
          const back: boolean =
            k === last && held === undefined && previous > 0;
          const start: number = times[back ? k : previous]!;
          const end: number = times[back ? previous : k]!;
          const origin: number[][] = knots[previous]!;
          const route: number[][] = back
            ? path(destination, origin, start, end, true)
            : path(origin, destination, start, end, held !== undefined);
          const along: ReturnType<typeof prepareReadHumanArmSeedPathAt> =
            prepareReadHumanArmSeedPathAt(route);
          for (let j: number = previous + 1; j < k; ++j)
            knots[j] = splitHumanArmCoordinates(
              along((times[j]! - start) / (end - start)),
            );
        }
        knots[k] = destination;
        previous = k;
      }
      return context.rest.map((_: number[], a: number): number[][] =>
        knots.map((pose: number[][]): number[] => [...pose[a]!]),
      );
    };
  }

  /*
   * Read the first shared hold's feasibility without solving its trajectory.
   * Parameter problem: The problem.
   * Parameter context: Its context.
   * Returns: The reader of the solved pose, or undefined if there is no shared
   * hold, at a proposed trajectory's coordinates at these knots, by arm.
   * When the first shared hold has no feasible pose.
   */
  export function prepareHeld(
    problem: IProblem,
    context: HumanArmTrajectoryModel.IContext,
  ): (
    from: readonly (readonly (readonly number[])[])[],
  ) => number[][] | undefined {
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(context);
    let k: number = 1;
    while (
      k < context.n &&
      !(
        inner(k) &&
        context.sites.every(
          (
            sites: readonly (HumanArmTrajectoryModel.ISite | undefined)[],
          ): boolean => sites[k] !== undefined,
        )
      )
    )
      ++k;
    if (k === context.n) return (): undefined => undefined;
    const hold: number = k;
    const solve: ReturnType<typeof prepareHumanArmSeedHold> =
      prepareHumanArmSeedHold(
        problem,
        context,
        hold,
        prepareHumanArmSeedInstant(problem),
      );
    return (
      from: readonly (readonly (readonly number[])[])[],
    ): number[][] =>
      solve(
        undefined,
        from.map(
          (arm: readonly (readonly number[])[]): readonly number[] =>
            arm[hold]!,
        ),
      );
  }

  /*
   * How a waypoint holds.
   */
  type IHold = IHoldNone | IHoldFixed | IHoldStill | IHoldSolved;

  /*
   * A waypoint that is no hold.
   */
  interface IHoldNone {
    /*
     * The kind.
     */
    kind: "none";
  }

  /*
   * A hold whose pose is already solved.
   */
  interface IHoldFixed {
    /*
     * The kind.
     */
    kind: "fixed";

    /*
     * Its pose.
     */
    pose: number[][];
  }

  /*
   * A hold that reads what the one before it read.
   */
  interface IHoldStill {
    /*
     * The kind.
     */
    kind: "still";
  }

  /*
   * A hold solved for.
   */
  interface IHoldSolved {
    /*
     * The kind.
     */
    kind: "solved";

    /*
     * Its solve.
     */
    solve: ReturnType<typeof prepareHumanArmSeedHold>;
  }
}

/*
 * Search in joint space and time. A state approaching a hold uses the
 * allowances at that frame, with task points enforced at the goal itself.
 * A motion's states are read with the margins their readings leave, and a
 * state the margin of a reading beside it covers is valid unread
 * (`prepareHumanArmMotionDisplacement`), so the search and its result are the ones every
 * state's reading gives. Where the sampler finds no path, TrajOpt's straight
 * line is its initial iterate (Schulman et al. 2014, IJRR 33:1251, section
 * VIII-A).
 */
function preparePath(
  space: IHumanArmSeedSpace,
  scene: HumanArmTrajectoryModel.IContext,
): (
  from: number[][],
  to: number[][],
  start: number,
  end: number,
  hold: boolean,
) => number[][] {
  const nearest: ReturnType<typeof prepareNearest> = prepareNearest(
    scene.times,
  );
  const waypoints: readonly IHumanArmMotionBoundWaypoint[] =
    prepareHumanArmMotionBoundWaypoints(scene);
  const { read, compared } = prepareHumanArmMotionBoundStates(
    scene,
    waypoints,
  );
  const covers: ReturnType<typeof prepareHumanArmMotionCoverage> =
    prepareHumanArmMotionCoverage(scene);
  return (
    from: number[][],
    to: number[][],
    start: number,
    end: number,
    hold: boolean,
  ): number[][] => {
    const dims: number = from.length * HUMAN_ARM_DIMENSIONS;
    const origin: number[] = [...from.flat(), 0];
    const goal: number[] = [...to.flat(), 1];
    function configuration(q: readonly number[]): IHumanArmMotionBoundState {
      return {
        k: nearest(start + q[dims]! * (end - start)),
        q: splitHumanArmCoordinates(q.slice(0, dims)),
        tasks: hold && q[dims]! >= 1,
      };
    }
    return (
      HumanArmConnect.connect<IHumanArmMotionBoundComparison>({
        start: origin,
        goal,
        low: space.low,
        high: space.high,
        discs: space.discs,
        valid: (q: readonly number[]): boolean => {
          const state: IHumanArmMotionBoundState = configuration(q);
          const { approach, hold: held }: IHumanArmMotionBoundWaypoint =
            waypoints[state.k]!;
          return (
            (state.tasks ? held : approach)(state.q).value <=
            HUMAN_ARM_TRAJECTORY_TOLERANCE
          );
        },
        // A motion's state is compared with the readings on both sides of it:
        // its chains are read once for both.
        reading: {
          cover: (
            q: readonly number[],
          ): HumanArmConnect.Cover<IHumanArmMotionBoundComparison> | null => {
            const known: IHumanArmMotionBoundRead | null = read(
              configuration(q),
            );
            return known === null ? null : covers(known);
          },
          state: (q: readonly number[]): IHumanArmMotionBoundComparison =>
            compared(configuration(q)),
        },
        scale: Math.abs(end - start),
        velocities: from.flatMap(
          (): readonly number[] => HUMAN_ARM_COORDINATE_RATES,
        ),
      }) ?? [origin, goal]
    );
  };
}

/*
 * Whether hold knot `k` reads what hold knot `j` read: the same base and every
 * arm's same site. A ratio of a grasp's or a rest's depth also changes with
 * the time wherever an arm is off its site, so such a knot is never still.
 */
function prepareStill(
  problem: HumanArmSeed.IProblem,
): (j: number, k: number) => boolean {
  const { bases, arms, ratio }: HumanArmSeed.IProblem = problem;
  return (j: number, k: number): boolean =>
    (ratio === undefined ||
      arms.every(
        (arm: HumanArmSeed.IProblem["arms"][number]): boolean =>
          arm.sites[k] !== undefined,
      )) &&
    same(bases[j], bases[k]) &&
    arms.every((arm: HumanArmSeed.IProblem["arms"][number]): boolean =>
      same(arm.sites[j], arm.sites[k]),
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
  const first: [string, unknown][] = fields(a);
  const second: [string, unknown][] = fields(b);
  return (
    first.length === second.length &&
    first.every(
      ([name, value]: [string, unknown], i: number): boolean =>
        name === second[i]![0] && same(value, second[i]![1]),
    )
  );
}

/*
 * A record's own fields in the order of their names.
 */
function fields(record: object): [string, unknown][] {
  return Object.entries(record).sort(
    ([a]: [string, unknown], [b]: [string, unknown]): number =>
      a < b ? -1 : a > b ? 1 : 0,
  );
}

/*
 * Find the nearest frame to a sample on the ascending frame grid.
 */
function prepareNearest(times: readonly number[]): (t: number) => number {
  const last: number = times.length - 1;
  const atOrAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  return (t: number): number => {
    const high: number = Math.min(last, Math.max(1, atOrAfter(t)));
    const low: number = Math.max(0, high - 1);
    return t - times[low]! <= times[high]! - t ? low : high;
  };
}
