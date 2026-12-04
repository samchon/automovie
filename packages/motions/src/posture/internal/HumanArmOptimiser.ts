import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieMotionHumanSequentialConvex,
} from "@automovie/interface";

import { HUMAN_ARM_COORDINATE_RATES } from "../../internal/arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../../internal/sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import type { HumanArmSeed } from "./HumanArmSeed";
import {
  prepareHumanArmTrajectoryConvexification,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmTrajectoryConvexification";
import type {
  IHumanArmTrajectoryConvexProblem,
} from "../../internal/arm-trajectory/clearance/IHumanArmTrajectoryConvexProblem";
import type {
  IHumanArmTrajectoryKnotRates,
} from "../../internal/arm-trajectory/timing/IHumanArmTrajectoryKnotRates";
import {
  prepareHumanArmKnotRates,
} from "../../internal/arm-trajectory/timing/prepareHumanArmKnotRates";
import {
  prepareReadHumanArmKnots,
} from "../../internal/arm-trajectory/timing/prepareReadHumanArmKnots";
import {
  prepareReduceHumanArmKnots,
} from "../../internal/arm-trajectory/timing/prepareReduceHumanArmKnots";
import {
  prepareHumanArmKnotWeights,
} from "../../internal/arm-trajectory/timing/prepareHumanArmKnotWeights";
import {
  prepareHumanArmKnotSpan,
} from "../../internal/arm-trajectory/timing/prepareHumanArmKnotSpan";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { prepareHumanArmSiteStepFeasible } from "../../internal/arm-trajectory/kinematics/prepareHumanArmSiteStepFeasible";
import { prepareHumanArmTrajectoryEvaluate } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryQuadratic } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic";
import { prepareHumanArmTrajectoryRateProjection } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryRateProjection";
import { prepareHumanArmTrajectorySmooth } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectorySmooth";
import { prepareHumanArmTrajectoryStep } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryStep";
import { prepareHumanQuadraticValue } from "../../internal/quadratic/prepareHumanQuadraticValue";
import { prepareHumanSequentialConvexMinimise } from "../../internal/sequential-convex/prepareHumanSequentialConvexMinimise";
import { preparePlaceHumanArm } from "../../internal/arm-placement/preparePlaceHumanArm";

/*
 * TrajOpt's solve of an arms' waypoints (Schulman et al. 2014, "Motion planning
 * with sequential convex optimization and convex collision checking", IJRR
 * 33:1251) under `HumanArmTrajectoryModel`'s objective and constraints:
 * trajopt's sequential convex loop (`HumanSequentialConvex`, the port of
 * `sco::BasicTrustRegionSQP::optimize`) at the settings trajopt's own
 * trajectory entry gives it (`OptimizeProblem`,
 * `src/trajopt/problem_description.cpp` lines 244-257,
 * github.com/joschu/trajopt at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause, Copyright (c) 2013, John Schulman). Each convex model
 * (`prepareHumanArmTrajectoryConvexification`) is solved inside the trust box, intersected with
 * the coordinates' hard ranges as `setTrustBoxConstraints` intersects it, by
 * the engine's prepared sparse quadratic solver. A model that
 * method cannot solve ends the solve failed, as trajopt's ends where its convex
 * solver fails.
 */
export namespace HumanArmOptimiser {
  /*
   * An optimised trajectory: its waypoints, their reading and the coefficient.
   */
  export interface IOptimised {
    /*
     * Each arm's coordinates at each waypoint.
     */
    x: number[][][];

    /*
     * Each arm's velocity and acceleration at each knot, where the waypoints
     * are knots on a finer frame grid; absent where they are read themselves.
     */
    rates?: IHumanArmTrajectoryKnotRates;

    /*
     * Their reading, which admits or refuses the path played.
     */
    evaluation: HumanArmTrajectoryModel.IEvaluation;

    /*
     * The merit coefficient the solve ended at.
     */
    penalty: number;
  }

  /*
   * Optimise from an iterate.
   * Parameter context: The problem's context.
   * Parameter fine: The context at the frame grid's instants over the same span.
   * When it holds more instants than `context`, the waypoints are knots:
   * every evaluation and linearisation is the grid's, on the knots'
   * interpolant, and the steps are the knots' (`prepareReadHumanArmKnots`);
   * absent, or for a still configuration, the waypoints are read themselves.
   * Parameter pinned: The hold poses whose positions stay fixed.
   * Parameter fixSite: The hold's hard contact equality, at its projection or a
   * point selected within an inscribed region.
   * Returns: The reader of the last iterate at the waypoints, its evaluation and
   * the merit coefficient it was reached at, from each arm's coordinates at each
   * waypoint, the first and the last waypoint staying; the merit coefficient to
   * start at, a solve continued from an earlier one of the same problem on other
   * waypoints (`penalty` of its result), set as trajopt's caller sets
   * `merit_error_coeff_`, trajopt's trajectory setting when absent; and the
   * knots' velocities and accelerations to start from, the minimum-jerk spline's
   * through the coordinates when absent (`prepareHumanArmKnotRates`).
   */
  export function prepareOptimise(
    context: HumanArmTrajectoryModel.IContext,
    fine?: HumanArmTrajectoryModel.IContext,
    pinned?: HumanArmSeed.IHolds,
    fixSite: boolean | "region" = false,
  ): (
    start: readonly (readonly (readonly number[])[])[],
    from?: number,
    rates?: IHumanArmTrajectoryKnotRates,
  ) => IOptimised {
    // With a frame grid finer than the waypoints, the waypoints are knots:
    // the model is read and linearised at every grid instant on their
    // interpolant, and each subproblem is carried onto the knots' steps.
    const grid: HumanArmTrajectoryModel.IContext | undefined =
      fine !== undefined && !context.still && fine.n > context.n
        ? fine
        : undefined;
    const read: HumanArmTrajectoryModel.IContext = grid ?? context;
    const knots: IKnots | undefined =
      grid === undefined ? undefined : prepareKnots(context, grid);

    // The clearance is read at the knots' own instants and over the
    // intervals between them, every motion term on every frame
    // (`HumanArmTrajectoryEvaluate`), trajopt's timesteps and the casts
    // between them.
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(read, knots?.contact);

    // The objective's exact quadratic terms, the same at every iterate.
    const convexify: ReturnType<
      typeof prepareHumanArmTrajectoryConvexification
    > = prepareHumanArmTrajectoryConvexification(
      read,
      prepareHumanArmTrajectorySmooth(read),
      fixSite,
    );
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(read);
    const limited: ReturnType<typeof prepareLimited> = prepareLimited(context);
    const projected: ReturnType<
      typeof prepareHumanArmTrajectoryRateProjection
    > = prepareHumanArmTrajectoryRateProjection(context);
    // A still solve's immovable endpoints are placed in their own frames,
    // each frame's stage prepared once here.
    const places: readonly (readonly (
      | ReturnType<ReturnType<typeof preparePlaceHumanArm>>
      | undefined
    )[])[] = read.still
      ? read.setups.map(
          (
            setup: IAutoMovieMotionHumanArmGeometry.ISetup,
            a: number,
          ): readonly (
            | ReturnType<ReturnType<typeof preparePlaceHumanArm>>
            | undefined
          )[] => {
            const place: ReturnType<typeof preparePlaceHumanArm> =
              preparePlaceHumanArm(setup);
            return read.frames[a]!.map(
              (
                frame: IAutoMovieMotionHumanArmGeometry.IFrame,
                k: number,
              ): ReturnType<ReturnType<typeof preparePlaceHumanArm>> | undefined =>
                inner(k) ? undefined : place(frame),
            );
          },
        )
      : [];
    const closest: ReturnType<typeof prepareClosest> = prepareClosest(
      context,
      pinned,
    );
    const rangesOf: ReturnType<typeof prepareRangesOf> = prepareRangesOf(
      context,
      grid !== undefined,
      pinned,
    );
    const stepped: ReturnType<typeof prepareStepped> = prepareStepped(
      context,
      grid !== undefined,
      pinned,
    );
    const feasible: ReturnType<typeof prepareHumanArmSiteStepFeasible> =
      prepareHumanArmSiteStepFeasible(HUMAN_ARM_TRAJECTORY_TOLERANCE);
    const startRates: ReturnType<typeof prepareHumanArmKnotRates> =
      prepareHumanArmKnotRates(context.times);
    return (
      start: readonly (readonly (readonly number[])[])[],
      from?: number,
      rates?: IHumanArmTrajectoryKnotRates,
    ): IOptimised => {
      // Place a still solve's immovable endpoint coordinates once before the
      // first convex iteration. Each trial then reads those same placements.
      const fixed: Parameters<typeof evaluate>[2] = read.still
        ? start.map((arm: readonly (readonly number[])[], a: number) =>
            arm.map(
              (
                q: readonly number[],
                k: number,
              ): IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =>
                places[a]![k]?.(q),
            ),
          )
        : undefined;

      let linearisation: ILinearisation | undefined;
      const problem: Parameters<
        typeof prepareHumanSequentialConvexMinimise<IIterate, IReading>
      >[0] = {
        closest: (it: IIterate): IIterate => ({
          x: it.x,
          ...(it.rates === undefined
            ? {}
            : {
                rates: projected(it.x, limited(it.rates)),
              }),
        }),
        evaluate: (x: IIterate): IReading => {
          const coordinates: number[][][] =
            knots === undefined ? x.x : knots.read(x.x, x.rates);
          const evaluation: HumanArmTrajectoryModel.IEvaluation = evaluate(
            coordinates,
            undefined,
            fixed,
          );
          return { ...evaluation, greatest: evaluation.worst.value, coordinates };
        },
        convexify: (
          x: IIterate,
          evaluation: IReading,
          coefficient: number,
        ): IModel => {
          // The rows are the iterate's own reading's pairs within trajopt's
          // contact distance of their bounds (`HUMAN_ARM_TRAJECTORY_CHECK`).
          // The merit loop can raise the penalty without accepting a new point.
          // Reuse its sampled coordinates and geometry, as in Ceres's
          // EvaluationCallback (include/ceres/evaluation_callback.h,
          // new_evaluation_point).
          if (linearisation === undefined || linearisation.point !== x) {
            const built: IHumanArmTrajectoryConvexProblem = convexify(
              evaluation.coordinates,
              evaluation,
            );
            linearisation = {
              point: x,
              solve: shell(
                knots === undefined ? built : knots.reduce(built),
                x,
                evaluation,
              ),
            };
          }
          const { solve } = linearisation;
          return {
            state: undefined,
            solve: (box: number): IStep => solve(box, coefficient),
          };
        },
      };

      // Bind the model and trust rows at the same point as its evaluation.
      function shell(
        model: IHumanArmTrajectoryConvexProblem,
        x: IIterate,
        evaluation: IReading,
      ): (box: number, penalty: number) => IStep {
        const value: ReturnType<typeof prepareHumanQuadraticValue> =
          prepareHumanQuadraticValue(model);
        // The box's rows, one per variable: a smaller box changes only their
        // two ends (`setTrustBoxConstraints`).
        const ranges: IRange[] = rangesOf(x, model.n);
        const order: readonly number[] | undefined = model.order;
        const boxed: IRange[] = order === undefined ? ranges : [];
        if (order !== undefined)
          order.forEach((i: number, original: number): void => {
            boxed[i] = ranges[original]!;
          });
        const siteRows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = fixSite
          ? model.rows.filter(
              (row) => row.weight === undefined && row.l === row.u,
            )
          : [];
        const sparse: ReturnType<typeof prepareHumanArmTrajectoryQuadratic> =
          prepareHumanArmTrajectoryQuadratic(model);
        const trust: ITrustBound[] = boxed.map(
          (): ITrustBound => ({ l: 0, u: 0 }),
        );
        return (box: number, penalty: number): IStep => {
          // lbtrust = fmax(x - box, lb), ubtrust = fmin(x + box, ub), as steps.
          for (let i: number = 0; i < boxed.length; ++i) {
            const { scale, low, high }: IRange = boxed[i]!;
            const bound: ITrustBound = trust[i]!;
            bound.l = Math.max(-box * scale, low);
            bound.u = Math.min(box * scale, high);
          }
          if (siteRows.some((row): boolean => !feasible(row, trust)))
            return { trial: x, merit: Infinity, failed: true };
          const solved: Float64Array | undefined = sparse(trust, penalty);
          if (solved === undefined)
            return { trial: x, merit: Infinity, failed: true };

          // The model merit: the convexified costs and the priced linearised
          // constraints at the solution. The model omits the costs' value at
          // the iterate, its constant, which the iterate's exact objective is.
          return {
            trial: stepped(
              x,
              order === undefined
                ? solved
                : Float64Array.from(order, (i: number): number => solved[i]!),
            ),
            merit: evaluation.objective + value(solved, undefined, penalty),
            failed: false,
          };
        };
      }

      const first: number[][][] = closest(start);
      const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
        IIterate,
        IReading
      > = prepareHumanSequentialConvexMinimise(problem, {
        ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
        ...TRAJECTORY,
        ...(from === undefined ? {} : { meritErrorCoeff: from }),
      })({
        x: first,
        ...(grid === undefined ? {} : { rates: rates ?? startRates(first) }),
      });
      const { coordinates: _coordinates, ...evaluation } = solved.evaluation;
      return {
        x: solved.x.x,
        ...(solved.x.rates === undefined ? {} : { rates: solved.x.rates }),
        evaluation,
        penalty: solved.coefficient,
      };
    };
  }

  /*
   * What a solve on knots reads of a frame grid finer than they are.
   */
  interface IKnots {
    /*
     * Whether each grid instant is a knot's own.
     */
    contact: boolean[];

    /*
     * Each arm's coordinates at the grid's instants.
     */
    read: ReturnType<typeof prepareReadHumanArmKnots>;

    /*
     * A grid subproblem carried onto the knots' steps.
     */
    reduce: ReturnType<typeof prepareReduceHumanArmKnots>;
  }

  /*
   * The knots of a context on a frame grid over the same span.
   */
  function prepareKnots(
    context: HumanArmTrajectoryModel.IContext,
    grid: HumanArmTrajectoryModel.IContext,
  ): IKnots {
    // A grid instant is a knot's own when a knot lies at its time: the grid's
    // times rise, and so do the knots', so each knot's time is met once at or
    // after its place among the grid's.
    const contact: boolean[] = new Array<boolean>(grid.n).fill(false);
    const atOrAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        grid.n,
        (index: number): number => grid.times[index]!,
      );
    for (const time of context.times) {
      const g: number = atOrAfter(time);
      if (grid.times[g] === time) contact[g] = true;
    }
    return {
      contact,
      read: prepareReadHumanArmKnots(context.times, grid.times),
      reduce: prepareReduceHumanArmKnots(
        context,
        grid.times.map(prepareHumanArmKnotWeights(context.times)),
      ),
    };
  }

  /*
   * The knots' rates nearest an iterate's within the coordinates' velocity
   * limits (`HUMAN_ARM_COORDINATE_RATES`), the moving knots' clamped and the
   * others kept, as the waypoints are projected into their ranges (`closest`),
   * so every trust box holds the step of no change.
   */
  function prepareLimited(
    c: HumanArmTrajectoryModel.IContext,
  ): (rates: IHumanArmTrajectoryKnotRates) => IHumanArmTrajectoryKnotRates {
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    return (
      rates: IHumanArmTrajectoryKnotRates,
    ): IHumanArmTrajectoryKnotRates => ({
      velocities: rates.velocities.map((arm: number[][]): number[][] =>
        arm.map((v: number[], k: number): number[] =>
          inner(k)
            ? v.map((value: number, d: number): number => {
                const rate: number = HUMAN_ARM_COORDINATE_RATES[d] ?? Infinity;
                return Math.min(rate, Math.max(-rate, value));
              })
            : [...v],
        ),
      ),
      accelerations: rates.accelerations.map((arm: number[][]): number[][] =>
        arm.map((v: number[]): number[] => [...v]),
      ),
    });
  }
  /*
   * The waypoints nearest an iterate inside the coordinates' hard ranges
   * (`OptProb::getClosestFeasiblePoint`): each inner waypoint projected by
   * `HumanArmTrajectoryModel.prepareRanged`, the others kept.
   */
  function prepareClosest(
    c: HumanArmTrajectoryModel.IContext,
    pinned?: HumanArmSeed.IHolds,
  ): (x: readonly (readonly (readonly number[])[])[]) => number[][][] {
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    const arms: readonly IClosestArm[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): IClosestArm => ({
        ranged: HumanArmTrajectoryModel.prepareRanged(c, a),
        held: c.sites[a]!.map(
          (
            site: HumanArmTrajectoryModel.ISite | undefined,
            k: number,
          ): number[] | undefined =>
            site === undefined ? undefined : pinned?.[k]?.[a],
        ),
      }),
    );
    return (x: readonly (readonly (readonly number[])[])[]): number[][][] =>
      x.map((arm: readonly (readonly number[])[], a: number): number[][] => {
        const { ranged, held }: IClosestArm = arms[a]!;
        return arm.map((v: readonly number[], k: number): number[] => [
          ...(held[k] ?? (inner(k) ? ranged(v) : v)),
        ]);
      });
  }

  /*
   * What the nearest waypoints in range read of one arm.
   */
  interface IClosestArm {
    /*
     * Its coordinates projected onto their ranges.
     */
    ranged: ReturnType<typeof HumanArmTrajectoryModel.prepareRanged>;

    /*
     * The hold pose its site pins it at, at each waypoint; none where it is
     * not pinned.
     */
    held: readonly (number[] | undefined)[];
  }

  /*
   * Each variable's hard range as a step from the iterate, the variable laid
   * out as `HumanArmTrajectoryModel.stepped` reads it: a boxed coordinate's
   * bounds less its value, the chart's two unbounded (its disc is met by the
   * projection after the step).
   */
  function prepareRangesOf(
    c: HumanArmTrajectoryModel.IContext,
    knotted: boolean,
    pinned?: HumanArmSeed.IHolds,
  ): (it: IIterate, n: number) => IRange[] {
    const stride: number = knotted ? 3 * c.width : c.width;
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    // A knot's velocity and acceleration are the subproblem's variables in
    // its own time scale (`prepareHumanArmKnotSpan`), in the
    // positions' units.
    const span: ReturnType<typeof prepareHumanArmKnotSpan> =
      prepareHumanArmKnotSpan(c.times);
    const variables: readonly IVariable[] = c.times.flatMap(
      (_: number, k: number): IVariable[] =>
        inner(k)
          ? c.free.flatMap((free: readonly number[], a: number): IVariable[] =>
              free.map(
                (d: number, f: number): IVariable => ({
                  base: (k - 1) * stride + c.offset[a]! + f,
                  a,
                  k,
                  d,
                  bound: c.bounds[a]![d] ?? null,
                  // Hold this arm's position only while it has a site of its own.
                  fixed:
                    pinned?.[k] !== undefined && c.sites[a]![k] !== undefined,
                  span: span(k),
                  rate: HUMAN_ARM_COORDINATE_RATES[d] ?? Infinity,
                }),
              ),
            )
          : [],
    );
    return (it: IIterate, n: number): IRange[] => {
      const out: IRange[] = Array.from(
        { length: n },
        (): IRange => ({ low: -Infinity, high: Infinity, scale: 1 }),
      );
      for (const variable of variables) {
        const { base, a, k, d, bound, fixed, rate }: IVariable = variable;
        if (bound !== null) {
          const value: number = it.x[a]![k]![d]!;
          out[base] = { low: bound[0] - value, high: bound[1] - value, scale: 1 };
        }
        if (fixed) out[base] = { low: 0, high: 0, scale: 1 };
        if (!knotted || it.rates === undefined) continue;
        // The velocity within the coordinate's own rate, the limit the
        // retiming holds it to (`HUMAN_ARM_COORDINATE_RATES`, TOPP-RA's
        // first-order constraint); the acceleration, which the retiming
        // leaves unbounded, only within the trust box.
        const v: number = it.rates.velocities[a]![k]![d]!;
        // An iterate the solver's own tolerance left just past the limit keeps
        // the step of no change in its range.
        out[base + c.width] = {
          low: Math.min(0, (-rate - v) * variable.span),
          high: Math.max(0, (rate - v) * variable.span),
          scale: 1,
        };
        out[base + 2 * c.width] = {
          low: -Infinity,
          high: Infinity,
          scale: 1,
        };
      }
      return out;
    };
  }

  /*
   * A waypoint's free coordinate as the subproblem's variables.
   */
  interface IVariable {
    /*
     * The index of its position's variable.
     */
    base: number;

    /*
     * The arm.
     */
    a: number;

    /*
     * The waypoint.
     */
    k: number;

    /*
     * The coordinate.
     */
    d: number;

    /*
     * Its hard range; none for the chart's two.
     */
    bound: Bound;

    /*
     * Whether its position stays where a hold pose pins it.
     */
    fixed: boolean;

    /*
     * The knot's own time scale.
     */
    span: number;

    /*
     * Its velocity limit.
     */
    rate: number;
  }

  /*
   * An iterate moved by a subproblem's solution: the positions by
   * `HumanArmTrajectoryModel.stepped`, the knots' velocities and accelerations
   * by their own steps, projected where a knot lies on a bound
   * (`HumanArmTrajectoryRateProjection`).
   */
  function prepareStepped(
    c: HumanArmTrajectoryModel.IContext,
    knotted: boolean,
    pinned?: HumanArmSeed.IHolds,
  ): (it: IIterate, solved: Float64Array) => IIterate {
    const width: number = c.width;
    const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
      HumanArmTrajectoryModel.prepareInner(c);
    // The steps are in the knot's own time scale
    // (`prepareHumanArmKnotSpan`).
    const span: ReturnType<typeof prepareHumanArmKnotSpan> =
      prepareHumanArmKnotSpan(c.times);
    const stepped: ReturnType<typeof prepareHumanArmTrajectoryStep> =
      prepareHumanArmTrajectoryStep(c, pinned);
    const projection: ReturnType<
      typeof prepareHumanArmTrajectoryRateProjection
    > = prepareHumanArmTrajectoryRateProjection(c);
    return (it: IIterate, solved: Float64Array): IIterate => {
      if (!knotted || it.rates === undefined)
        return { x: stepped(it.x, solved) };
      const count: number = solved.length / (3 * width);
      const positions: Float64Array = new Float64Array(count * width);
      for (let k: number = 0; k < count; ++k)
        for (let o: number = 0; o < width; ++o)
          positions[k * width + o] = solved[k * 3 * width + o]!;
      // A knot's values moved by its own steps, one block of its variables a
      // scale of the knot's time.
      function moved(
        values: readonly number[],
        a: number,
        k: number,
        block: number,
        scale: number,
      ): number[] {
        const out: number[] = [...values];
        if (inner(k))
          c.free[a]!.forEach((d: number, f: number): void => {
            out[d] =
              out[d]! +
              solved[(k - 1) * 3 * width + c.offset[a]! + f + block * width]! /
                scale;
          });
        return out;
      }
      const velocities: number[][][] = it.rates.velocities.map(
        (arm: number[][], a: number): number[][] =>
          arm.map((v: number[], k: number): number[] =>
            moved(v, a, k, 1, span(k)),
          ),
      );
      const accelerations: number[][][] = it.rates.accelerations.map(
        (arm: number[][], a: number): number[][] =>
          arm.map((v: number[], k: number): number[] =>
            moved(v, a, k, 2, span(k) * span(k)),
          ),
      );
      const x: number[][][] = stepped(it.x, positions);
      return {
        x,
        rates: projection(x, {
          velocities,
          accelerations,
        }),
      };
    };
  }

  /** The bounds of one trust row. */
  type ITrustBound = Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;

  /*
   * The solve's iterate: each arm's coordinates at each waypoint, and where the
   * waypoints are knots on a finer grid, each knot's velocity and
   * acceleration.
   */
  interface IIterate {
    /*
     * Each arm's coordinates at each waypoint.
     */
    x: number[][][];
    /*
     * The knots' rates; absent where the waypoints are read themselves.
     */
    rates?: IHumanArmTrajectoryKnotRates;
  }
  /*
   * An iterate's reading for the loop: the model's, with its greatest
   * violation.
   */
  interface IReading extends HumanArmTrajectoryModel.IEvaluation {
    /*
     * The worst violation past its slack (`IWorst.value`).
     */
    greatest: number;

    /** The iterate's coordinates on the grid used to evaluate it. */
    coordinates: number[][][];
  }

  /*
   * A variable's hard range as a step from the iterate.
   */
  interface IRange {
    /*
     * The least step.
     */
    low: number;

    /*
     * The greatest step.
     */
    high: number;

    /*
     * The trust box's scale in the variable's own units.
     */
    scale: number;
  }

  /*
   * One linearisation as the loop's model, and its solution inside a box.
   */
  interface IModel {
    state: undefined;
    solve: (box: number) => IStep;
  }

  /* Geometry and sparse preparation retained while the accepted point stays. */
  interface ILinearisation {
    point: IIterate;
    solve: (box: number, penalty: number) => IStep;
  }

  type IStep = IAutoMovieMotionHumanSequentialConvex.IStep<IIterate>;

  /*
   * A coordinate's hard range, as the context holds it.
   */
  type Bound = HumanArmTrajectoryModel.IContext["bounds"][number][number];
}

/*
 * Degrees in a radian: the arm's coordinates are near a degree a unit.
 */
const DEGREES: number = 180 / Math.PI;

/*
 * Trajopt's trajectory settings (`OptimizeProblem`, `problem_description.cpp`
 * lines 247-250 at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause): `max_iter_` 40, `min_approx_improve_frac_` .001,
 * `improve_ratio_threshold_` .2 and `merit_error_coeff_` 20; with the sco
 * defaults that carry a unit read in this model's units: trajopt's joint
 * variables are radians, so its box (`trust_box_size_` 0.1) and its least box
 * (`min_trust_box_size_` 1e-4) are in coordinate units, near a degree each; its
 * distances are metres, so its constraint tolerance (`cnt_tolerance_` 1e-4) is
 * in this model's millimetres.
 */
const TRAJECTORY: Readonly<
  Partial<IAutoMovieMotionHumanSequentialConvex.IParameters>
> = {
  maxIter: 40,
  minApproxImproveFrac: 0.001,
  improveRatioThreshold: 0.2,
  meritErrorCoeff: 20,
  trustBoxSize: 0.1 * DEGREES,
  minTrustBoxSize: 1e-4 * DEGREES,
  cntTolerance: 1e-4 * 1000,
};
