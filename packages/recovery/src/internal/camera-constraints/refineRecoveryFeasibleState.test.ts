import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryFeasibleFit,
  IAutoMovieRecoveryFeasibleModel,
  IAutoMovieRecoveryFeasibleProblem,
  IAutoMovieRecoverySqpOptions,
  IAutoMovieRecoveryUntiltedEstimate,
} from "../contracts";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { refineRecoveryFeasibleState } from "./refineRecoveryFeasibleState";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("refineRecoveryFeasibleState", (): void => {
  test("reports the chosen affine estimate before committing its update", (): void => {
    let argumentsCount: number = 0,
      notifications: number = 0,
      evaluations: number = 0;
    let estimateState: number = 0,
      estimateWidth: number = 0,
      estimateRows: number = 0;
    let selectedCount: number = 0,
      multiplierCount: number = 0;
    const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
      initial: 0,
      evaluate: (x: number): number => {
        evaluations++;
        return (x - 0.1) ** 2 / 2;
      },
      linearize: (x: number): IAutoMovieRecoveryFeasibleModel => ({
        width: 1,
        rows: [
          { indices: [0], values: [x - 0.1], offset: 0 },
          { indices: [0], values: [1], offset: 1 - x },
        ],
        physicalRows: [
          { indices: [0], values: [x - 0.1], offset: 0 },
          { indices: [0], values: [1], offset: 1 - x },
        ],
        fromMetric: (u: readonly number[]): number[] => u.slice(),
        toPhysicalCovector: (u: readonly number[]): number[] => u.slice(),
      }),
      retract: (x: number, u: readonly number[]): number => x + u[0],
      requestUntiltedEstimate: true,
      accepted: (
        ...args: [
          number,
          readonly number[],
          number,
          number,
          (IAutoMovieRecoveryUntiltedEstimate | null)?,
        ]
      ): undefined => {
        argumentsCount = args.length;
        notifications++;
        const current: IAutoMovieRecoveryUntiltedEstimate | null | undefined =
          args[4];
        estimateState = current === undefined ? 0 : current === null ? 1 : 2;
        estimateWidth = current?.width ?? 0;
        estimateRows = current?.rowCount ?? 0;
        selectedCount = current?.selected.length ?? 0;
        multiplierCount = current?.multipliers.length ?? 0;
      },
    };
    const direction: number = 10000;
    const auxiliary: IAutoMovieRecoverySqpOptions = {
      maxSweeps: 64,
      minimumSingularRatio: 1e-8,
    };
    const qualified: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        { ...problem, constraintValues: (): number[] => [] },
        2,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    assert.equal(
      qualified.acceptedSteps === 1 &&
        notifications === 1 &&
        argumentsCount === 5 &&
        estimateState === 2 &&
        estimateWidth === 1 &&
        estimateRows === 2 &&
        selectedCount === 0 &&
        multiplierCount === 0 &&
        nclose(qualified.state, 0.1, 1e-12),
      true,
      "selected tie keeps a qualified empty original estimate",
    );
    notifications = 0;
    const mixNull: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        {
          ...problem,
          evaluate: (x: number): number => (x - 2) ** 2 / 2,
          linearize: (x: number): IAutoMovieRecoveryFeasibleModel => ({
            width: 1,
            rows: [
              { indices: [0], values: [x - 2], offset: 0 },
              { indices: [0], values: [1], offset: 10 - x },
            ],
            physicalRows: [
              { indices: [0], values: [x - 2], offset: 0 },
              { indices: [0], values: [1], offset: 10 - x },
            ],
            fromMetric: (u: readonly number[]): number[] => u.slice(),
            toPhysicalCovector: (u: readonly number[]): number[] => u.slice(),
          }),
          constraintValues: (): number[] => [],
        },
        2,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    assert.equal(
      mixNull.acceptedSteps === 1 &&
        mixNull.trials.baseline === 1 &&
        mixNull.trials.nominal === 0 &&
        mixNull.lastSqp?.qualified === true &&
        notifications === 1 &&
        estimateState === 2 &&
        selectedCount === 0 &&
        multiplierCount === 0,
      true,
      "complete affine estimate survives unavailable mixed direction",
    );
    notifications = 0;
    const requested: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        problem,
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    assert.equal(
      requested.acceptedSteps === 1 &&
        notifications === 1 &&
        argumentsCount === 5 &&
        estimateState === 1,
      true,
      "remaining-one estimate is unavailable rather than invented zero",
    );
    const absent: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        { ...problem, requestUntiltedEstimate: undefined },
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    assert.equal(
      argumentsCount === 4 &&
        estimateState === 0 &&
        nclose(requested.state, absent.state, 1e-15) &&
        JSON.stringify(requested.trials) === JSON.stringify(absent.trials),
      true,
      "absent request preserves four arguments and the trials",
    );
    notifications = 0;
    const initial: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        { ...problem, initial: 0.1 },
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    const refused: NonNullable<ReturnType<typeof refineRecoveryFeasibleState<number>>["value"]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        {
          ...problem,
          evaluate: (x: number): number | null => (x === 0 ? 0.005 : null),
        },
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    evaluations = 0;
    let missingOwner: boolean = false;
    try {
      requireRecoveryValue(refineRecoveryFeasibleState(
        { ...problem, accepted: undefined },
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    } catch {
      missingOwner = true;
    }
    assert.equal(
      initial.converged &&
        initial.iterations === 0 &&
        refused.acceptedSteps === 0 &&
        notifications === 0 &&
        missingOwner &&
        evaluations === 0,
      true,
      "no selection has no borrowed handoff",
    );
    const marker: Error = new Error("estimate-precommit");
    let callbackError: boolean = false;
    try {
      requireRecoveryValue(refineRecoveryFeasibleState(
        {
          ...problem,
          accepted: (): never => {
            throw marker;
          },
        },
        1,
        1e-8,
        direction,
        (): undefined => undefined,
        auxiliary,
      ));
    } catch (error: unknown) {
      callbackError = error === marker;
    }
    assert.equal(
      callbackError && notifications === 0,
      true,
      "precommit original errors are propagated",
    );
  });

  test("returns the cancellation of any poll without a further evaluation", (): void => {
    let evaluations: number = 0;
    const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
      initial: 0,
      evaluate: (x: number): number => {
        evaluations++;
        return Math.cosh(x - 1);
      },
      linearize: (x: number): IAutoMovieRecoveryFeasibleModel => {
        const rows: IAutoMovieSimplexAtom[] = [
          { indices: [0], values: [Math.sinh(x - 1)], offset: 0 },
          { indices: [0], values: [1], offset: 2 - x },
        ];
        return { width: 1, rows, physicalRows: rows, fromMetric: (u: readonly number[]): number[] => u.slice() };
      },
      retract: (x: number, u: readonly number[]): number => x + u[0],
    };
    let polls: number = 0;
    const whole: ReturnType<typeof refineRecoveryFeasibleState<number>> = refineRecoveryFeasibleState(problem, 40, 1e-8, 10000, (): undefined => {
      polls++;
    });
    assert.ok(whole.success && whole.value.acceptedSteps > 1);
    const stopped: ReturnType<typeof recoveryCancellation> = recoveryCancellation("fit");
    for (let last: number = 1; last <= polls; last += 7) {
      let count: number = 0,
        before: number = 0;
      const ended: ReturnType<typeof refineRecoveryFeasibleState<number>> = refineRecoveryFeasibleState(problem, 40, 1e-8, 10000, () => {
        if (++count < last) return undefined;
        before = evaluations;
        return stopped;
      });
      assert.ok(!ended.success && ended.errors[0] === stopped.errors[0]);
      assert.deepEqual([count, evaluations], [last, before]);
    }
  });

  test("distinguishes constrained optima, outward stalling and curvature", (): void => {
    interface IRecoveryFeasibleObservation {
      /** Evaluated states: the initial one and every accepted or rejected trial. */
      evaluations: number;
    }

    interface IRecoveryFeasibleSpecification {
      /** Authored feasible physical starting coordinates. */
      start: number[];

      /** Every complete residual block, including explicit repeated measurements. */
      residuals: (state: readonly number[]) => number[][];

      /** Physical residual Jacobians in the same block/component order. */
      derivatives: (state: readonly number[]) => number[][][];
    }

    const specifications: IRecoveryFeasibleSpecification[] = [
      {
        start: [1.5],
        residuals: (s: readonly number[]): number[][] => [
          [s[0]],
          ...[0, 1, 2].map((): number[] => [s[0] - 3]),
        ],
        derivatives: (): number[][][] => [[[1]], [[1]], [[1]], [[1]]],
      },
      {
        start: [0, 0],
        residuals: (s: readonly number[]): number[][] => [
          [s[0] + 2],
          ...[0, 1, 2].map((): number[] => [s[0] - 1]),
          [s[1] - 1],
        ],
        derivatives: (): number[][][] => [
          [[1, 0]],
          [[1, 0]],
          [[1, 0]],
          [[1, 0]],
          [[0, 1]],
        ],
      },
      {
        start: [2, 0],
        residuals: (s: readonly number[]): number[][] => [
          [s[0], s[1]],
          ...[0, 1, 2].map((): number[] => [s[0] - 3]),
          [s[1] - 1],
        ],
        derivatives: (): number[][][] => [
          [
            [1, 0],
            [0, 1],
          ],
          [[1, 0]],
          [[1, 0]],
          [[1, 0]],
          [[0, 1]],
        ],
      },
    ];
    const observed: IRecoveryFeasibleObservation[] = [];
    const notifications: number[] = new Array<number>(6).fill(0);
    const notificationChecks: boolean[] = [];
    const notify =
      (
        at: number,
      ): NonNullable<IAutoMovieRecoveryFeasibleProblem<number[]>["accepted"]> =>
      (
        base: number[],
        increment: readonly number[],
        oldCost: number,
        newCost: number,
      ): undefined => {
        notifications[at]++;
        function objective(q: readonly number[]): number {
          return specifications[at % 3].residuals(q).reduce(
            (sum: number, row: number[]): number => {
              const norm: number = Math.hypot(...row);
              return sum + norm * (norm / (Math.hypot(1, norm) + 1));
            },
            0,
          );
        }
        notificationChecks.push(
          increment.length === base.length &&
            nclose(oldCost, objective(base), 1e-12) &&
            nclose(
              newCost,
              objective(
                base.map(
                  (value: number, axis: number): number =>
                    value + increment[axis],
                ),
              ),
              1e-12,
            ),
        );
      };
    const problems: IAutoMovieRecoveryFeasibleProblem<number[]>[] =
      specifications.map(
        (
          specification: (typeof specifications)[number],
        ): IAutoMovieRecoveryFeasibleProblem<number[]> => ({
          initial: specification.start.slice(),
          evaluate: (state: number[]): number | null => {
            const residuals: number[][] = specification.residuals(state);
            if (
              residuals.some((row: number[]): boolean => Math.hypot(...row) > 2)
            )
              return null;
            return residuals.reduce((sum: number, row: number[]): number => {
              const norm: number = Math.hypot(...row);
              return sum + norm * (norm / (Math.hypot(1, norm) + 1));
            }, 0);
          },
          linearize: (state: number[]): IAutoMovieRecoveryFeasibleModel => {
            const residuals: number[][] = specification.residuals(state);
            const derivatives: number[][][] = specification.derivatives(state);
            const gradient: number[] = new Array<number>(state.length).fill(0);
            const constraints: IAutoMovieSimplexAtom[] = residuals.map(
              (row: number[], at: number): IAutoMovieSimplexAtom => {
                const norm: number = Math.hypot(...row);
                const derivative: number[] = new Array<number>(state.length).fill(
                  0,
                );
                for (let axis: number = 0; axis < state.length; axis++)
                  for (
                    let component: number = 0;
                    component < row.length;
                    component++
                  ) {
                    const product: number =
                      row[component] * derivatives[at][component][axis];
                    gradient[axis] += product / Math.hypot(1, norm);
                    derivative[axis] += product / 2;
                  }
                return {
                  indices: state.map((_: number, axis: number): number => axis),
                  values: derivative,
                  offset: 1 - (norm * norm) / 4,
                };
              },
            );
            const rows: IAutoMovieSimplexAtom[] = [
              {
                indices: state.map((_: number, axis: number): number => axis),
                values: gradient,
                offset: 0,
              },
              ...constraints,
            ];
            return {
              rows,
              physicalRows: rows,
              width: state.length,
              fromMetric: (step: readonly number[]): number[] => step.slice(),
              toPhysicalCovector: (value: readonly number[]): number[] =>
                value.slice(),
            };
          },
          retract: (state: number[], step: readonly number[]): number[] =>
            state.map((value: number, axis: number): number => value + step[axis]),
          constraintValues: (
            state: number[],
            selected: readonly number[],
          ): number[] => {
            const residuals: number[][] = specification.residuals(state);
            return selected.map(
              (row: number): number =>
                Math.hypot(...residuals[row - 1]) ** 2 / 4 - 1,
            );
          },
        }),
      );
    const results: IAutoMovieRecoveryFeasibleFit<number[]>[] = problems.map(
      (
        problem: IAutoMovieRecoveryFeasibleProblem<number[]>,
        at: number,
      ): IAutoMovieRecoveryFeasibleFit<number[]> => {
        const row: IRecoveryFeasibleObservation = { evaluations: 0 };
        observed.push(row);
        return requireRecoveryValue(refineRecoveryFeasibleState(
          {
            ...problem,
            evaluate: (state: number[]): number | null => {
              row.evaluations++;
              return problem.evaluate(state);
            },
            accepted: notify(at),
          },
          100,
          1e-8,
          10000,
          (): undefined => undefined,
        ));
      },
    );
    const accelerated: IAutoMovieRecoveryFeasibleFit<number[]>[] = problems.map(
      (
        problem: IAutoMovieRecoveryFeasibleProblem<number[]>,
        at: number,
      ): IAutoMovieRecoveryFeasibleFit<number[]> => {
        const row: IRecoveryFeasibleObservation = { evaluations: 0 };
        observed.push(row);
        return requireRecoveryValue(refineRecoveryFeasibleState(
          {
            ...problem,
            evaluate: (state: number[]): number | null => {
              row.evaluations++;
              return problem.evaluate(state);
            },
            accepted: notify(3 + at),
          },
          100,
          1e-8,
          10000,
          (): undefined => undefined,
          {
            maxSweeps: 64,
            minimumSingularRatio: 1e-8,
          },
        ));
      },
    );
    let lower: number = 0,
      upper: number = Math.PI / 6;
    for (let iteration: number = 0; iteration < 80; iteration++) {
      const theta: number = (lower + upper) / 2;
      const x: number = 2 * Math.cos(theta),
        y: number = 2 * Math.sin(theta);
      const derivative: number =
        (-3 * y * (x - 3)) / Math.hypot(1, x - 3) +
        (x * (y - 1)) / Math.hypot(1, y - 1);
      if (derivative < 0) lower = theta;
      else upper = theta;
    }
    const expected: number[][] = [
      [2],
      [0, 1],
      [2 * Math.cos((lower + upper) / 2), 2 * Math.sin((lower + upper) / 2)],
    ];
    const normalChecks: boolean[] = [...results, ...accelerated].map(
      (result: IAutoMovieRecoveryFeasibleFit<number[]>, at: number): boolean =>
        result.converged &&
        result.normalKktQualified &&
        result.termination === "kkt" &&
        result.state.every((value: number, axis: number): boolean =>
          nclose(value, expected[at % 3][axis], 1e-5),
        ) &&
        problems[at % 3].evaluate(result.state) !== null &&
        result.finalCost < result.initialCost &&
        result.stationarity !== null &&
        result.complementarity !== null &&
        result.complementarity <= 1e-8 &&
        result.iterations === observed[at].evaluations - 1 &&
        result.acceptedSteps === notifications[at] &&
        result.trials.baseline +
          result.trials.nominal +
          result.trials.numerical +
          result.trials.corrected +
          result.trials.half ===
          result.iterations &&
        result.trials.qualifiedUnselected +
          result.trials.infeasible +
          result.trials.nondecreasing +
          result.trials.armijo ===
          result.iterations - result.acceptedSteps,
    );
    const abnormalRows: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [-1], offset: 0 },
      { indices: [], values: [], offset: 0 },
    ];
    const abnormal: IAutoMovieRecoveryFeasibleFit<number[]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        {
          initial: [0],
          evaluate: (s: number[]): number | null => (s[0] === 0 ? -s[0] : null),
          linearize: (): IAutoMovieRecoveryFeasibleModel => ({
            rows: abnormalRows,
            physicalRows: abnormalRows,
            width: 1,
            fromMetric: (step: readonly number[]): number[] => step.slice(),
          }),
          retract: (s: number[], d: readonly number[]): number[] => [s[0] + d[0]],
        },
        100,
        1e-8,
        100,
        (): undefined => undefined,
      ));
    const exhausted: IAutoMovieRecoveryFeasibleFit<number[]> =
      requireRecoveryValue(refineRecoveryFeasibleState(
        problems[2],
        1,
        1e-8,
        10000,
        (): undefined => undefined,
      ));
    const incompleteCheck: boolean =
      !abnormal.converged &&
      abnormal.termination === "abnormal-or-stalled" &&
      !abnormal.normalKktQualified &&
      abnormal.acceptedSteps === 0 &&
      abnormal.stationarity === null &&
      !exhausted.converged &&
      exhausted.termination === "iteration-budget";
    const tangentCheck: boolean = [0.25, 0.5, 1].every(
      (step: number): boolean =>
        problems[1].evaluate([step, step]) === null &&
        problems[2].evaluate([2, step]) === null,
    );
    assert.equal(
      normalChecks.every((value: boolean): boolean => value) &&
        incompleteCheck &&
        tangentCheck &&
        notificationChecks.every((value: boolean): boolean => value) &&
        accelerated[2].trials.corrected > 0,
      true,
      `complete analytic cases: ${JSON.stringify({ normal: results, accelerated, abnormal, exhausted })}`,
    );
  });

  test("keeps cost and feasibility gates around curvature corrections", (): void => {
    const initial: number[] = [2, 0];
    const original: string = JSON.stringify(initial);
    const marker: Error = new Error("selected-constraint-callback");
    const records: IAutoMovieRecoveryFeasibleFit<number[]>[] = [];
    const trials: number[] = [];
    const limits: number[] = [];
    let originalError: boolean = false;
    for (const limit of [2, 3])
      for (const kind of ["outside", "cost", "unsupported", "throw"]) {
        let count: number = 0;
        const problem: IAutoMovieRecoveryFeasibleProblem<number[]> = {
          initial,
          evaluate: (state: number[]): number | null => {
            count++;
            if (
              (state[0] ** 2 + state[1] ** 2) / 4 > 1 ||
              (kind === "outside" && 10000 * state[1] ** 2 > 0.001)
            )
              return null;
            return -0.01 * state[1] + (kind === "cost" ? 2 * state[1] ** 2 : 0);
          },
          linearize: (
            state: number[],
          ): ReturnType<
            IAutoMovieRecoveryFeasibleProblem<number[]>["linearize"]
          > => {
            const rows: IAutoMovieRecoveryFeasibleModel["rows"] = [
              {
                indices: [0, 1],
                values: [0, -0.01 + (kind === "cost" ? 4 * state[1] : 0)],
                offset: 0,
              },
              {
                indices: [0, 1],
                values: [state[0] / 2, state[1] / 2],
                offset: 1 - (state[0] ** 2 + state[1] ** 2) / 4,
              },
              ...(kind === "outside"
                ? [
                    {
                      indices: [1],
                      values: [20000 * state[1]],
                      offset: 0.001 - 10000 * state[1] ** 2,
                    },
                  ]
                : []),
            ];
            return {
              width: 2,
              rows,
              physicalRows: rows,
              fromMetric: (value: readonly number[]): number[] => value.slice(),
              toPhysicalCovector: (value: readonly number[]): number[] =>
                value.slice(),
            };
          },
          retract: (state: number[], step: readonly number[]): number[] => [
            state[0] + step[0],
            state[1] + step[1],
          ],
          constraintValues: (
            state: number[],
            selected: readonly number[],
          ): number[] | null => {
            if (kind === "throw") throw marker;
            if (kind === "unsupported") return null;
            return selected.map((row: number): number =>
              row === 1
                ? (state[0] ** 2 + state[1] ** 2) / 4 - 1
                : 10000 * state[1] ** 2 - 0.001,
            );
          },
        };
        try {
          const fit: IAutoMovieRecoveryFeasibleFit<number[]> =
            requireRecoveryValue(refineRecoveryFeasibleState(
              problem,
              limit,
              1e-8,
              10000,
              (): undefined => undefined,
              { maxSweeps: 64, minimumSingularRatio: 1e-8 },
            ));
          records.push(fit);
          // The first evaluation is that of the initial state.
          trials.push(count - 1);
          limits.push(limit);
        } catch (error: unknown) {
          if (kind !== "throw" || limit !== 3) throw error;
          originalError = error === marker && count === 3;
        }
      }
    assert.equal(
      records.length === 7 &&
        originalError &&
        JSON.stringify(initial) === original &&
        records.every(
          (fit: IAutoMovieRecoveryFeasibleFit<number[]>, at: number): boolean =>
            !fit.converged &&
            fit.iterations === limits[at] &&
            trials[at] === limits[at] &&
            fit.termination === "iteration-budget",
        ) &&
        [0, 1, 4, 5].every(
          (at: number): boolean =>
            records[at].acceptedSteps === 0 && records[at].state === initial,
        ) &&
        records[0].trials.infeasible === 2 &&
        records[0].trials.corrected === 0 &&
        records[4].trials.infeasible === 3 &&
        records[4].trials.corrected === 1 &&
        records[4].lastSqp?.correctionSupported === true &&
        records[1].trials.infeasible === 1 &&
        records[1].trials.nondecreasing === 1 &&
        records[1].trials.armijo === 0 &&
        records[5].trials.infeasible === 1 &&
        records[5].trials.nondecreasing === 2 &&
        records[5].trials.armijo === 0 &&
        [2, 3, 6].every(
          (at: number): boolean =>
            records[at].acceptedSteps >= 1 &&
            records[at].state[0] ** 2 + records[at].state[1] ** 2 <= 4,
        ) &&
        records[2].trials.baseline === 1 &&
        records[2].trials.nominal === 1 &&
        records[2].acceptedSteps === 1 &&
        records[6].acceptedSteps === 2 &&
        records[6].lastSqp?.reason === "trial-constraint-values-unavailable",
      true,
      `complete original gates and actual trials: ${JSON.stringify(records)}`,
    );
  });

  test("distinguishes fixed inward tilt from physical-norm SQP rates", (): void => {
    const checks: boolean[] = [];
    const records: IAutoMovieRecoveryFeasibleFit<number>[][] = [];
    for (const pair of [
      [1, 1],
      [9, 1],
      [9, 0.25],
    ]) {
      const a: number = pair[0],
        h: number = pair[1],
        root: number = Math.sqrt(h);
      const fits: IAutoMovieRecoveryFeasibleFit<number>[] = [];
      for (const accelerated of [false, true]) {
        const states: number[] = [],
          evaluations: number[] = [];
        let measurements: number = 0;
        const problem: IAutoMovieRecoveryFeasibleProblem<number> = {
          initial: -0.5,
          evaluate: (state: number): number | null => {
            evaluations.push(state);
            return state <= 0 ? -a * state : null;
          },
          linearize: (
            state: number,
          ): ReturnType<
            IAutoMovieRecoveryFeasibleProblem<number>["linearize"]
          > => {
            states.push(state);
            return {
              width: 1,
              rows: [
                { indices: [0], values: [-a / root], offset: 0 },
                { indices: [0], values: [1 / root], offset: -state },
              ],
              physicalRows: [
                { indices: [0], values: [-a], offset: 0 },
                { indices: [0], values: [1], offset: -state },
              ],
              fromMetric: (value: readonly number[]): number[] => [
                value[0] / root,
              ],
              toPhysicalCovector: (value: readonly number[]): number[] => [
                value[0] * root,
              ],
            };
          },
          retract: (state: number, step: readonly number[]): number => state + step[0],
          constraintValues: (
            state: number,
            selected: readonly number[],
          ): number[] => {
            measurements++;
            return selected.map((): number => state);
          },
        };
        const fit: IAutoMovieRecoveryFeasibleFit<number> =
          requireRecoveryValue(refineRecoveryFeasibleState(
            problem,
            100,
            1e-8,
            10000,
            (): undefined => undefined,
            accelerated ? { maxSweeps: 64, minimumSingularRatio: 1e-8 } : undefined,
          ));
        fits.push(fit);
        checks.push(
          fit.iterations === fit.acceptedSteps + fit.trials.qualifiedUnselected &&
            measurements === 0 &&
            evaluations.length === fit.iterations + 1 &&
            evaluations.every((value: number): boolean => value <= 0) &&
            states.length === fit.acceptedSteps + 1 &&
            states.every((value: number): boolean => value <= 0) &&
            states.slice(1).every((state: number, at: number): boolean => {
              const s: number = -states[at];
              const expected: number = accelerated
                ? -(a / (1 + a)) * s ** 3
                : -(a / (1 + a)) * s;
              const allowance: number = 64 * Number.EPSILON * (1 + a + h);
              const baseline: number = -(a / (1 + a)) * s;
              return (
                h * s < a &&
                (h * s) / (1 + a) < a &&
                (nclose(state, expected, allowance) ||
                  (accelerated &&
                    Math.abs(expected) <= allowance &&
                    state >= baseline - allowance &&
                    state <= expected + allowance))
              );
            }),
        );
        if (accelerated)
          checks.push(
            fit.converged &&
              fit.normalKktQualified &&
              fit.termination === "kkt" &&
              fit.iterations < 26 &&
              fit.stationarity !== null &&
              fit.stationarity <= 1e-8 * a &&
              fit.complementarity !== null &&
              fit.complementarity <= 1e-8,
          );
        else
          checks.push(
            a === 1
              ? fit.converged && fit.iterations === 26
              : !fit.converged &&
                  fit.termination === "iteration-budget" &&
                  fit.iterations === 100,
          );
      }
      records.push(fits);
    }
    assert.equal(
      checks.every((value: boolean): boolean => value),
      true,
      `physical boundary rates: ${JSON.stringify(records)}`,
    );
  });
});
