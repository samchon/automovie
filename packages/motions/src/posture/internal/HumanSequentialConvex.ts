import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

/*
 * Minimise from an iterate (`BasicTrustRegionSQP::optimize`).
 * Parameter problem: The problem.
 * Parameter start: The first iterate (`initialize`).
 * Parameter parameters: The loop's parameters.
 * Returns: The last iterate taken, its reading, how the solve ended and the
 * merit coefficient it ended at.
 */
export function humanSequentialConvexMinimise<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
>(
  problem: IAutoMovieMotionHumanSequentialConvex.IProblem<X, E>,
  start: X,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): IAutoMovieMotionHumanSequentialConvex.IResult<X, E> {
  // x_ = prob_->getClosestFeasiblePoint(x_), then the first iteration's
  // evaluateConstraintViols and evaluateCosts.
  let x: X = problem.closest(start);
  let current: E = problem.evaluate(x);
  let coefficient: number = parameters.meritErrorCoeff;
  let box: number = parameters.trustBoxSize;

  // The merit adjustment loop.
  for (
    let increases: number = 0;
    increases < parameters.maxMeritCoeffIncreases;
    ++increases
  ) {
    const ended: ISqp<X, E> = sqp(
      problem,
      x,
      current,
      coefficient,
      box,
      parameters,
    );
    x = ended.x;
    current = ended.current;
    box = ended.box;

    // OPT_FAILED and OPT_SCO_ITERATION_LIMIT go to cleanup at once.
    if (ended.status !== "converged")
      return { x, evaluation: current, status: ended.status, coefficient };

    // penaltyadjustment: the constraints met to the tolerance end the
    // solve; otherwise the coefficient grows and the box is kept at least
    // as wide as a shrink from just above its least would leave it.
    if (current.greatest < parameters.cntTolerance)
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
}

/*
 * The SQP loop at one merit coefficient (`optimize`, lines 238-371): one
 * convexification per iteration, the trust-region loop inside it.
 */
function sqp<X, E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation>(
  problem: IAutoMovieMotionHumanSequentialConvex.IProblem<X, E>,
  from: X,
  reading: E,
  coefficient: number,
  width: number,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): ISqp<X, E> {
  let x: X = from;
  let current: E = reading;
  let box: number = width;
  for (let iter: number = 1; ; ++iter) {
    const model: IAutoMovieMotionHumanSequentialConvex.IModel<X> =
      problem.convexify(x, current, coefficient);
    while (box >= parameters.minTrustBoxSize) {
      const step: IAutoMovieMotionHumanSequentialConvex.IStep<X> =
        model.solve(box);
      if (step.failed) return { x, current, box, status: "failed" };
      const next: E = problem.evaluate(step.trial);
      const oldMerit: number =
        current.objective + coefficient * current.violation;
      const newMerit: number = next.objective + coefficient * next.violation;
      const approxMeritImprove: number = oldMerit - step.merit;
      const exactMeritImprove: number = oldMerit - newMerit;
      const meritImproveRatio: number =
        exactMeritImprove / approxMeritImprove;
      if (approxMeritImprove < parameters.minApproxImprove)
        return { x, current, box, status: "converged" };
      if (approxMeritImprove / oldMerit < parameters.minApproxImproveFrac)
        return { x, current, box, status: "converged" };
      else if (
        exactMeritImprove < 0 ||
        meritImproveRatio < parameters.improveRatioThreshold
      )
        box *= parameters.trustShrinkRatio;
      else {
        x = step.trial;
        current = next;
        box *= parameters.trustExpandRatio;
        break;
      }
    }
    if (box < parameters.minTrustBoxSize)
      return { x, current, box, status: "converged" };
    else if (iter >= parameters.maxIter)
      return { x, current, box, status: "scoIterationLimit" };
  }
}

/*
 * Where one coefficient's SQP loop left the solve.
 */
interface ISqp<X, E> {
  /*
   * The iterate.
   */
  x: X;

  /*
   * Its exact reading.
   */
  current: E;

  /*
   * The box.
   */
  box: number;

  /*
   * How the SQP loop ended.
   */
  status: IAutoMovieMotionHumanSequentialConvex.Status;
}
