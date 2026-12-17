import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

/**
 * Minimise with TrajOpt's trust-region SQP (`BasicTrustRegionSQP::optimize`).
 *
 * Start from the problem's closest point and keep the last accepted state
 * while increasing the merit penalty.
 */
export function prepareHumanSequentialConvexMinimise<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S = undefined,
>(
  problem: IProblem<X, E, S>,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): (start: X) => IAutoMovieMotionHumanSequentialConvex.IResult<X, E> {
  const sqp: (from: ISqpStart<X, E, S>, coefficient: number) => ISqp<X, E, S> =
    prepareSqp(problem, parameters);
  return (start: X): IAutoMovieMotionHumanSequentialConvex.IResult<X, E> => {
    // x_ = prob_->getClosestFeasiblePoint(x_), then the first iteration's
    // evaluateConstraintViols and evaluateCosts.
    let x: X = problem.closest(start);
    let current: E = problem.evaluate(x);
    let coefficient: number = parameters.meritErrorCoeff;
    let box: number = parameters.trustBoxSize;
    let state: S | undefined = undefined;

    // The merit adjustment loop.
    for (
      let increases: number = 0;
      increases < parameters.maxMeritCoeffIncreases;
      ++increases
    ) {
      const ended: ISqp<X, E, S> = sqp({ x, current, box, state }, coefficient);
      x = ended.x;
      current = ended.current;
      box = ended.box;
      state = ended.state;

      // OPT_FAILED and OPT_SCO_ITERATION_LIMIT go to cleanup at once.
      if (ended.status !== "converged")
        return { x, evaluation: current, status: ended.status, coefficient };

      // penaltyadjustment: the constraints met to the tolerance end the
      // solve; otherwise the coefficient grows and the box is kept at least
      // as wide as a shrink from just above its least would leave it.
      if (
        current.greatest < parameters.cntTolerance ||
        problem.admitted?.(current) === true
      )
        return { x, evaluation: current, status: "converged", coefficient };
      coefficient *= parameters.meritCoeffIncreaseRatio;
      box = Math.max(
        box,
        (parameters.minTrustBoxSize / parameters.trustShrinkRatio) * 1.5,
      );
    }
    return {
      x,
      evaluation: current,
      status: "penaltyIterationLimit",
      coefficient,
    };
  };
}

/**
 * The SQP loop at one merit coefficient (`optimize`, lines 238-371): one
 * convexification per iteration, the trust-region loop inside it.
 * Parameter problem: The problem.
 * Parameter parameters: The loop's parameters.
 * Returns: The reader of where the loop leaves the solve, from where it starts
 * and the coefficient.
 */
function prepareSqp<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S,
>(
  problem: IProblem<X, E, S>,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): (from: ISqpStart<X, E, S>, coefficient: number) => ISqp<X, E, S> {
  return (
    from: ISqpStart<X, E, S>,
    coefficient: number,
  ): ISqp<X, E, S> => {
    let { x, current, box, state }: ISqpStart<X, E, S> = from;
    for (let iter: number = 1;; ++iter) {
      const model: IModel<X, S> = problem.convexify(
        x,
        current,
        coefficient,
        state,
      );
      state = model.state;
      const oldMerit: number = current.objective +
        coefficient * current.violation;
      while (box >= parameters.minTrustBoxSize) {
        const step: IStep<X, S> = model.solve(box, state);
        state = step.state;
        if (step.failed) return { x, current, box, state, status: "failed" };
        const approxMeritImprove: number = oldMerit - step.merit;
        // TrajOpt 23335de0, BasicTrustRegionSQP::optimize, tests model
        // convergence before deciding whether the trial replaces the iterate.
        if (approxMeritImprove < parameters.minApproxImprove)
          return { x, current, box, state, status: "converged" };
        if (approxMeritImprove / oldMerit < parameters.minApproxImproveFrac)
          return { x, current, box, state, status: "converged" };
        const next: E = problem.evaluate(step.trial);
        const newMerit: number = next.objective + coefficient * next.violation;
        const exactMeritImprove: number = oldMerit - newMerit;
        const meritImproveRatio: number =
          exactMeritImprove / approxMeritImprove;
        if (
          exactMeritImprove < 0 ||
          meritImproveRatio < parameters.improveRatioThreshold
        )
          box *= parameters.trustShrinkRatio;
        else {
          x = step.trial;
          current = next;
          box *= parameters.trustExpandRatio;
          if (problem.admitted?.(current) === true)
            return { x, current, box, state, status: "converged" };
          break;
        }
      }
      if (box < parameters.minTrustBoxSize)
        return { x, current, box, state, status: "converged" };
      else if (iter >= parameters.maxIter)
        return { x, current, box, state, status: "scoIterationLimit" };
    }
  };
}

/**
 * The problem, whose models hand one solve's state to the next where they have
 * any.
 */
interface IProblem<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S,
> {
  /**
   * The point of the hard set nearest an iterate.
   */
  closest(x: X): X;

  /**
   * An iterate's exact reading.
   */
  evaluate(x: X): E;

  /**
   * Optional early admission check evaluated on accepted iterates before
   * escalating merit penalties.
   */
  admitted?: (evaluation: E) => boolean;

  /**
   * The convex model about an iterate at a merit coefficient, from the state
   * the last solve left.
   */
  convexify(
    x: X,
    evaluation: E,
    coefficient: number,
    state: S | undefined,
  ): IModel<X, S>;
}

/**
 * A convex model about an iterate.
 */
interface IModel<X, S> {
  /**
   * The state its first solve takes.
   */
  state?: S;

  /**
   * The solution inside a box, from the state the last solve left.
   */
  solve(box: number, state: S | undefined): IStep<X, S>;
}

/**
 * A convex model's solution inside a box, and the state it leaves.
 */
interface IStep<X, S> extends IAutoMovieMotionHumanSequentialConvex.IStep<X> {
  state?: S;
}

/**
 * Where one coefficient's SQP loop starts.
 */
type ISqpStart<X, E, S> = Omit<ISqp<X, E, S>, "status">;

/**
 * Where one coefficient's SQP loop left the solve.
 */
interface ISqp<X, E, S> {
  /**
   * The iterate.
   */
  x: X;

  /**
   * Its exact reading.
   */
  current: E;

  /**
   * The box.
   */
  box: number;

  /**
   * The state the last solve left.
   */
  state: S | undefined;

  /**
   * How the SQP loop ended.
   */
  status: IAutoMovieMotionHumanSequentialConvex.Status;
}
