import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HumanArmOptimiser } from "./HumanArmOptimiser";
import { HumanArmSeed } from "./HumanArmSeed";
import type { HumanArmTrajectory } from "./HumanArmTrajectory";
import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryReading } from "../../internal/arm-trajectory/solver/IHumanArmTrajectoryReading";
import { closeHumanArmPaceDuration } from "../../internal/arm-trajectory/timing/closeHumanArmPaceDuration";
import { isHumanArmMirrorLeftFirst } from "../../internal/arm-trajectory/solver/isHumanArmMirrorLeftFirst";
import { mirrorHumanArmRefusal } from "./mirrorHumanArmRefusal";
import { mirrorHumanArmTrajectory } from "./mirrorHumanArmTrajectory";
import { prepareHumanArmHermite } from "./prepareHumanArmHermite";
import { prepareHumanArmTrajectoryContext } from "./prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryPlayback } from "../../internal/arm-trajectory/timing/prepareHumanArmTrajectoryPlayback";
import { prepareReadHumanArmPaceSlower } from "../../internal/arm-trajectory/timing/prepareReadHumanArmPaceSlower";
import { readHumanArmFrameGrid } from "./readHumanArmFrameGrid";
import { splitHumanArmWaypoints } from "../../internal/arm-trajectory/solver/splitHumanArmWaypoints";
import { windowHumanArmTrajectoryContext } from "../../internal/arm-trajectory/kinematics/windowHumanArmTrajectoryContext";

/*
 * One stretch of an arm trajectory solved by trajectory optimisation alone:
 * TrajOpt's penalty sequential convex optimisation on a few knots (Schulman et
 * al. 2014, Algorithm 1, `HumanArmOptimiser`), which reads the knots and the
 * intervals between them; the path played between the knots, read on the frame
 * grid, admits or refuses the solve, knots added only where the trajectory between
 * them fails, with no other start tried. It is
 * the solve `planHumanArmTrajectory` runs on a stretch its laid trajectory fails or
 * on a whole span, and the solve a caller runs on a stretch of its own trajectory
 * where the arm's closed-form fit loses its admissible swivel (`plan`).
 */
export namespace HumanArmTrajectoryStretch {
  /*
   * A problem read on given waypoints' seconds.
   */
  export type Reading = (
    times: readonly number[],
  ) => HumanArmTrajectory.IProblem;

  /*
   * The context builder the solve reads every refinement's problem with.
   */
  export type ContextOf = ReturnType<typeof prepareHumanArmTrajectoryContext>;

  /*
   * What a solve reads its knots on.
   */
  export interface IGrid {
    /*
     * The problem on given seconds, in the plan's own reading (mirrored where
     * the plan is).
     */
    reading: Reading;

    /*
     * The context builder.
     */
    contextOf: ContextOf;

    /*
     * The frame grid's seconds.
     */
    grid: readonly number[];

    /*
     * The frame grid's context, the admission's reading.
     */
    fine: HumanArmTrajectoryModel.IContext;
  }

  /*
   * The knots a solve stands on.
   */
  export interface IKnots {
    /*
     * The knots' indices on the frame grid, ascending, its first and last
     * included.
     */
    knots: number[];

    /*
     * The problem on the knots' seconds.
     */
    problem: HumanArmTrajectory.IProblem;

    /*
     * Its context.
     */
    context: HumanArmTrajectoryModel.IContext;
  }

  /*
   * A solve's end: its knots, their coordinates and their reading on the frame
   * grid.
   */
  export interface ISolved extends IKnots {
    /*
     * Each arm's coordinates at each knot.
     */
    x: number[][][];

    /*
     * Each arm's velocity and acceleration at each knot, the optimiser's.
     */
    rates?: HumanArmTrajectoryKnots.IRates;

    /*
     * Exact hold positions carried through refinement and pacing.
     */
    pinned?: HumanArmSeed.IHolds;

    /*
     * The optimiser's last evaluation.
     */
    evaluation: HumanArmTrajectoryModel.IEvaluation;

    /*
     * The penalty it reached.
     */
    penalty: number;

    /*
     * The played interpolant's frame-grid reading.
     */
    played: IHumanArmTrajectoryReading;
  }

  /*
   * The frame grid's instants nearest given seconds, as knots: the first and
   * the last instant always, no instant twice.
   * Parameter grid: The frame grid's seconds.
   * Returns: The reader of the knots' grid indices, ascending, at seconds,
   * ascending.
   */
  export function prepareSnap(
    grid: readonly number[],
  ): (times: readonly number[]) => number[] {
    const segment: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        grid.length,
        (index: number): number => grid[index]!,
        "next",
      );
    return (times: readonly number[]): number[] => {
      const out: number[] = [0];
      for (const t of times) {
        const k: number = segment(t);
        const near: number =
          Math.abs(grid[k + 1]! - t) <= Math.abs(grid[k]! - t) ? k + 1 : k;
        if (near > out[out.length - 1]!) out.push(near);
      }
      if (out[out.length - 1] !== grid.length - 1) out.push(grid.length - 1);
      return out;
    };
  }

  /*
   * The problem and its context on given knots.
   * Parameter on: The grid.
   * Parameter knots: The knots' grid indices.
   * Returns: The knots.
   */
  export function on(grid: IGrid, knots: number[]): IKnots {
    const problem: HumanArmTrajectory.IProblem = grid.reading(
      knots.map((g: number): number => grid.grid[g]!),
    );
    return { knots, problem, context: knotted(grid, knots, problem) };
  }

  /*
   * The context of knots at grid instants. Every knot is an instant of the
   * fine grid, read on the same law there, so the fine context already holds
   * each knot's geometry, sites and allowances: its window
   * (`HumanArmTrajectoryContext.window`) reads them instead of building them
   * again. A window whose last waypoint changes its reference arm is built
   * afresh.
   * Parameter grid: The grid.
   * Parameter knots: The knots' grid indices.
   * Parameter problem: The problem on the knots.
   * Returns: The knots' context.
   */
  export function knotted(
    grid: IGrid,
    knots: readonly number[],
    problem: HumanArmTrajectory.IProblem,
  ): HumanArmTrajectoryModel.IContext {
    return (
      windowHumanArmTrajectoryContext(grid.fine, knots, grid.fine.still) ??
      grid.contextOf(problem, grid.fine)
    );
  }

  /*
   * The knots' trajectory solved from a seed, and solved again only where the
   * knots are too few for the trajectory between them.
   *
   * The knots stay few, TrajOpt's few timesteps, and the solver reads them
   * alone: each convexification evaluates and linearises the model at the
   * knots, with continuous casts over the intervals between them (TrajOpt's
   * timesteps and casts, Schulman et al. 2014, section V; drake's
   * `KinematicTrajectoryOptimization` likewise places its path constraints at
   * chosen path parameters, `AddPathPositionConstraint(lb, ub, s)` in
   * `planning/trajectory_optimization/kinematic_trajectory_optimization.cc`
   * at commit a09e1934c7ef). The trajectory played between the knots is their
   * quintic interpolant on the rates the playback takes
   * (`HumanArmTrajectoryKnots.bounded`), read once on the frame grid after
   * each solve, and that reading admits or refuses the path played at every
   * instant. Where it fails on the trajectory between knots (a swept reading, or
   * any term at a frame strictly between two knots), the knots lack the
   * freedom to route the trajectory there: each such interval is split at its
   * middle frame, and the path is solved on, warm, from its own played trajectory
   * carried onto the knots at the penalty it reached, every other interval as
   * it was (trajopt subdivides only the interval its longest valid segment
   * exceeds; Schulman et al. 2013, section V). A failure at the knots
   * themselves is the problem's, and no knot is added for it. Each pass halves
   * the intervals it splits and an interval of one frame is never split, so the
   * passes are at most the base-two logarithm of the longest interval's
   * frames.
   *
   * The casts between two knots read the hull of the two poses, which the
   * quintic between them can leave; and the knots' rates follow their
   * positions. Where the knots alone end refused, the solve runs again from
   * the same seed reading the knots' interpolant on every frame between them
   * (`HumanArmTrajectoryKnots`: each knot's position, velocity and
   * acceleration the subproblem's variables, the grid's rows carried onto
   * them), which admits or refuses the span as the planner did before the
   * knots were read alone.
   * Parameter grid: The grid.
   * Parameter from: The knots the seed stands on.
   * Parameter seed: Each arm's coordinates at each knot.
   * Parameter penalty: The penalty to start at; the optimiser's own when absent.
   * Parameter pinned: The solved hold poses. If present, each new hold knot is also
   * solved before its position is fixed.
   * Parameter evaluateFine: The full evaluator already prepared on `grid.fine`,
   * when available.
   * Returns: The solve's end, on the knots it ended on.
   */
  export function optimise(
    grid: IGrid,
    from: IKnots,
    seed: number[][][],
    penalty?: number,
    pinned?: HumanArmSeed.IHolds,
    evaluateFine?: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>,
  ): ISolved {
    const evaluate:
      | ReturnType<typeof prepareHumanArmTrajectoryEvaluate>
      | undefined =
      !from.context.still && grid.fine.n > from.context.n
        ? (evaluateFine ?? prepareHumanArmTrajectoryEvaluate(grid.fine))
        : undefined;
    const alone: ISolved = solve(
      grid,
      from,
      seed,
      penalty,
      pinned,
      false,
      evaluate,
    );
    return met(alone)
      ? alone
      : solve(grid, from, seed, penalty, pinned, true, evaluate);
  }

  /*
   * Whether a solve's played trajectory is admitted on the frame grid.
   * Parameter solved: The solve's end.
   * Returns: Whether its frame-grid reading is within the tolerance.
   */
  export function met(solved: ISolved): boolean {
    return (
      solved.played.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
    );
  }
  /*
   * The refusal of a solve its frame-grid reading does not admit, in the plan's
   * own reading. A path that breaks anything but its speed (`placement`) is
   * refused for that: no longer span meets it. A path that breaks only its
   * speed is met by the same path over a longer span (Hollerbach 1984, "Dynamic
   * scaling of manipulator trajectories"), so its `duration` refusal names the
   * span its fastest probe's speed over the bound needs, read at the knots and
   * on the frame grid, and the solution it was reached at is told.
   * Parameter grid: The grid.
   * Parameter last: The unadmitted solve.
   * Returns: The refusal, and a `duration` refusal's solution.
   */
  export function refused(grid: IGrid, last: ISolved): IRefused {
    const at: readonly number[] = last.context.times;
    const n: number = last.context.n;
    const span: number = at[n - 1]! - at[0]!;
    const reading: HumanArmTrajectoryModel.IEvaluation = last.played.evaluation;
    const worst: HumanArmTrajectoryModel.IWorst =
      reading.placement.value > HUMAN_ARM_TRAJECTORY_TOLERANCE
        ? reading.placement
        : reading.worst;
    const arms: string = last.problem.arms
      .map((a: HumanArmTrajectory.IArm): string => a.side)
      .join(" and ");
    if (worst.axis !== "duration")
      return {
        refusal: new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: worst.axis,
        value: worst.value,
        feasible: null,
        reason: `no path of the ${arms} arm over the action keeps the hand on its site, the arm clear and its speed within the law's own pace: ${worst.what}`,
        fix: "put the hand on a site its arm reaches with the body clear",
        }),
      };
    return {
      state: { times: [...at], x: last.x, penalty: last.penalty },
      refusal: new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "duration",
      value: span,
      feasible: {
        kind: "range",
        minimum: closeHumanArmPaceDuration(
          span *
            Math.max(
              prepareReadHumanArmPaceSlower(last.context)(last.x),
              prepareReadHumanArmPaceSlower(grid.fine)(last.played.x),
            ),
        ),
        maximum: null,
        unit: "s",
      },
      reason: `no path of the ${arms} arm over the action keeps the hand on its site, the arm clear and its speed within the law's own pace: ${worst.what}`,
      fix: "give the action more time",
      }),
    };
  }

  /*
   * An unadmitted solve's refusal, and the solution a `duration` refusal was
   * reached at.
   */
  export interface IRefused {
    refusal: AutoMovieMotionHumanRefusal;
    state?: HumanArmTrajectory.IMirrorTold["state"];
  }

  /*
   * Each arm's trajectory a solve's knots play.
   * Parameter solved: The solve's end.
   * Returns: Each arm's reader, in the problem's order, and the solution.
   */
  export function played(solved: ISolved): HumanArmTrajectory.ISolved {
    const rates: HumanArmTrajectoryKnots.IRates =
      solved.rates ??
      HumanArmTrajectoryKnots.prepareBounded(solved.context)(solved.x);
    return {
      trajectories: solved.problem.arms.map(
        (
          _: HumanArmTrajectory.IArm,
          a: number,
        ): ReturnType<typeof prepareHumanArmTrajectoryPlayback> =>
          prepareHumanArmTrajectoryPlayback(
            solved.context.setups,
            solved.context.times,
            solved.x,
            a,
            rates,
          ),
      ),
      state: {
        times: [...solved.context.times],
        x: solved.x,
        penalty: solved.penalty,
      },
    };
  }

  /*
   * A stretch of a caller's own arm trajectory solved by trajectory optimisation
   * alone: from each arm's given state at the stretch's first instant
   * (`IArm.rest`) to its given state at the last (`IArm.back`), or to its site
   * there where none is given, through the problem's sites and clear of what
   * its bases hold, seeded by each arm's straight interpolation in the
   * optimiser's coordinates between those states (its rest held where the end
   * is open). A caller reaches for it where its closed-form fit loses the
   * admissible swivel it continued; the stretch is one problem, solved once,
   * and refused where its frame-grid reading does not admit it.
   * Parameter read: The stretch's problem on given seconds: its first waypoint's
   * arms are their `rest`, the last's their `back` where given, every site
   * the hand's on the stretch.
   * Parameter times: The stretch's first knots' seconds, ascending, its first and
   * last instants included.
   * Returns: Each arm's trajectory, in the problem's order, and the solution.
   * When the solve's frame-grid reading does not admit
   * it, naming the worst miss.
   */
  export function plan(
    read: Reading,
    times: readonly number[],
  ): HumanArmTrajectory.ISolved {
    const frames: number[] = readHumanArmFrameGrid(
      times[0]!,
      times[times.length - 1]!,
    );
    const author: HumanArmTrajectory.IProblem = read(frames);
    const flip: boolean = isHumanArmMirrorLeftFirst(author);
    const reading: Reading = flip
      ? (at: readonly number[]): HumanArmTrajectory.IProblem =>
          mirrorHumanArmTrajectory(read(at))
      : read;
    const problem: HumanArmTrajectory.IProblem = flip
      ? mirrorHumanArmTrajectory(author)
      : author;
    const contextOf: ContextOf = prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(
        (arm: HumanArmTrajectory.IArm): AutoMovieHumanSide => arm.side,
      ),
    );
    const grid: IGrid = {
      reading,
      contextOf,
      grid: frames,
      fine: contextOf(problem),
    };
    const from: IKnots = on(grid, prepareSnap(frames)(times));
    const c: HumanArmTrajectoryModel.IContext = from.context;
    const span: number = c.times[c.n - 1]! - c.times[0]!;
    const seed: number[][][] = c.rest.map(
      (rest: number[], a: number): number[][] =>
        c.times.map((t: number): number[] => {
          const u: number = c.open ? 0 : (t - c.times[0]!) / span;
          return rest.map(
            (v: number, d: number): number => v + (c.back[a]![d]! - v) * u,
          );
        }),
    );
    const solved: ISolved = optimise(grid, from, seed);
    if (met(solved)) return played(solved);
    const { refusal }: IRefused = refused(grid, solved);
    throw flip ? mirrorHumanArmRefusal(refusal) : refusal;
  }

  /*
   * One refinement of a stretch's knots (`optimise`): the solver reading the
   * knots alone, or the knots' interpolant on every frame of the grid
   * (`dense`).
   */
  function solve(
    grid: IGrid,
    from: IKnots,
    seed: number[][][],
    penalty: number | undefined,
    pinned: HumanArmSeed.IHolds | undefined,
    dense: boolean,
    evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> | undefined,
  ): ISolved {
    let at: IKnots = from;
    // Read alone, the knots' rates are the playback's own, so the trajectory
    // read on the frame grid is the trajectory played.
    function knotRates(
      on: IKnots,
      answer: HumanArmOptimiser.IOptimised,
    ): HumanArmOptimiser.IOptimised {
      return !dense && !on.context.still && grid.fine.n > on.context.n
        ? {
            ...answer,
            rates: HumanArmTrajectoryKnots.prepareBounded(on.context)(answer.x),
          }
        : answer;
    }
    let solved: HumanArmOptimiser.IOptimised = knotRates(
      at,
      HumanArmOptimiser.prepareOptimise(
        at.context,
        dense ? grid.fine : undefined,
        pinned,
      )(seed, penalty),
    );
    let played: IHumanArmTrajectoryReading;
    for (;;) {
      const knotted: boolean = !at.context.still && grid.fine.n > at.context.n;
      const x: number[][][] = knotted
        ? HumanArmTrajectoryKnots.prepareRead(
            at.context.times,
            grid.fine.times,
          )(solved.x, solved.rates)
        : solved.x;
      // Read alone, the knots leave the trajectory between them to the frame
      // grid's reading. Read densely, the solve read the trajectory's terms on
      // the grid already and only its pairs at the knots: the grid's
      // reading certifies its point and reverse-corner contacts before it
      // admits the trajectory or attributes a refusal only to its pace.
      // Refinement starts on knots, so every knotted pass has an evaluator.
      const evaluation: HumanArmTrajectoryModel.IEvaluation =
        knotted &&
        (!dense ||
          solved.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
          ? evaluate!(x)
          : solved.evaluation;
      played = { x, evaluation };
      if (!knotted || evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
        break;
      const knots: number[] = at.knots;
      // Each interval whose trajectory fails between its knots past the
      // tolerance: one of whose sweeps fails (the reading keeps an
      // interval's sweeps by its first knot), or one with a failing frame
      // strictly inside it. One of a single frame cannot be split.
      const affected: number[] = [];
      knots.forEach((g: number, i: number): void => {
        if (i + 1 >= knots.length || knots[i + 1]! - g < 2) return;
        let fails: boolean = evaluation.swept.some((arm) =>
          (arm[g] ?? []).some(
            (sweep) =>
              1000 * (sweep.lower - sweep.clear) >
              HUMAN_ARM_TRAJECTORY_TOLERANCE,
          ),
        );
        for (let h: number = g + 1; h < knots[i + 1]!; ++h)
          if (evaluation.failing[h]) fails = true;
        if (fails) affected.push(i);
      });
      if (affected.length === 0) break;
      const next: IKnots = on(
        grid,
        splitHumanArmWaypoints(knots, [...affected]),
      );
      // The played trajectory carried onto the new knots: each new knot's
      // position, velocity and acceleration read on the old knots' quintics,
      // so the solve continues from the trajectory it ended on.
      const before: readonly number[] = at.context.times;
      const rates: HumanArmTrajectoryKnots.IRates | undefined = solved.rates;
      const values: number[][][][] = solved.x.map(
        (arm: number[][], a: number): number[][][] => {
          if (rates === undefined) {
            const curve: ReturnType<typeof prepareHumanArmHermite> =
              prepareHumanArmHermite(before, arm);
            return next.knots.map((g: number): number[][] => [
              curve(grid.grid[g]!).coordinates,
            ]);
          }
          const read: ReturnType<typeof HumanArmTrajectoryKnots.prepareAt> =
            HumanArmTrajectoryKnots.prepareAt(
              before,
              arm,
              rates.velocities[a]!,
              rates.accelerations[a]!,
            );
          return next.knots.map((g: number): number[][] =>
            read(grid.grid[g]!),
          );
        },
      );
      const carried: number[][][] = values.map(
        (arm: number[][][]): number[][] =>
          arm.map((v: number[][]): number[] => v[0]!),
      );
      at = next;
      if (pinned !== undefined)
        pinned = HumanArmSeed.prepareHolds(
          at.problem,
          at.context,
          before,
          pinned,
        )(carried);
      solved = knotRates(
        at,
        HumanArmOptimiser.prepareOptimise(
          at.context,
          dense ? grid.fine : undefined,
          pinned,
        )(
          carried,
          solved.penalty,
          !dense || rates === undefined
            ? undefined
            : {
                velocities: values.map((arm: number[][][]): number[][] =>
                  arm.map((v: number[][]): number[] => v[1]!),
                ),
                accelerations: values.map((arm: number[][][]): number[][] =>
                  arm.map((v: number[][]): number[] => v[2]!),
                ),
              },
        ),
      );
    }
    return {
      ...at,
      ...solved,
      played,
      ...(pinned === undefined ? {} : { pinned }),
    };
  }
}
