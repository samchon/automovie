import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleCandidate,
  IAutoMovieRecoveryFeasibleProblem,
  IAutoMovieRecoveryFeasibleTrialSelection,
  IAutoMovieRecoveryFeasibleTrials,
  IAutoMovieRecoverySqpArc,
} from "../contracts";

/** Select a qualified trial from one unchanged optimization base. */
export function selectRecoveryFeasibleTrial<State>(
  problem: IAutoMovieRecoveryFeasibleProblem<State>,
  state: State,
  cost: number,
  baseline: readonly number[],
  baselineSlope: number,
  arc: IAutoMovieRecoverySqpArc | null,
  mixedSlope: number,
  remaining: number,
  trials: IAutoMovieRecoveryFeasibleTrials,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
): IAutoMovieResult<IAutoMovieRecoveryFeasibleTrialSelection<State>, IAutoMovieRecoveryError.ICancelled, null> {
  if (
    remaining < 1 ||
    baseline.length < 1 ||
    baselineSlope >= 0 ||
    (arc !== null && arc.step !== null && mixedSlope >= 0)
  )
    throw new Error(
      "camera-feasible: bounded actual comparison and descent slopes required",
    );
  let used: number = 0,
    qualified: number = 0;
  const best: IAutoMovieRecoveryFeasibleCandidate<State>[] = [];
  function evaluate(
    step: readonly number[],
    amount: number,
    correction: readonly number[] | null,
    slope: number,
    path: "baseline" | "nominal" | "numerical" | "corrected" | "half",
  ): IAutoMovieResult<IAutoMovieRecoveryFeasibleCandidate<State>, IAutoMovieRecoveryError.ICancelled, null> {
    if (used >= remaining)
      throw new Error("camera-feasible: actual comparison horizon exceeded");
    const polled: ReturnType<typeof checkpoint> = checkpoint();
    if (polled?.success === false) return polled;
    used++;
    trials[path]++;
    const increment: number[] = step.map((value: number, at: number): number =>
      correction === null
        ? amount * value
        : amount * value + amount * amount * correction[at]!,
    );
    const trial: State = problem.retract(state, increment);
    const trialCost: number | null = problem.evaluate(trial);
    const candidate: IAutoMovieRecoveryFeasibleCandidate<State> = {
      state: trial,
      cost: trialCost,
      increment,
      qualified:
        trialCost !== null &&
        trialCost < cost &&
        trialCost <= cost + 1e-4 * amount * slope,
    };
    if (candidate.qualified) {
      qualified++;
      if (best.length === 0 || trialCost! < best[0]!.cost!) best[0] = candidate;
    } else if (trialCost === null || trialCost === Infinity) {
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      trials.infeasible++;
      trials.lastFailure = "actual-qualification";
    } else if (trialCost >= cost) {
      trials.nondecreasing++;
      trials.lastFailure = "nondecreasing-cost";
    } else {
      trials.armijo++;
      trials.lastFailure = "armijo";
    }
    return { success: true, value: candidate };
  }
  const first: ReturnType<typeof evaluate> = evaluate(
    baseline,
    1,
    null,
    baselineSlope,
    "baseline",
  );
  if (!first.success) return first;
  if (used < remaining && arc !== null && arc.step !== null) {
    const measured: ReturnType<typeof evaluate> = evaluate(
      arc.step,
      1,
      null,
      mixedSlope,
      arc.report.numericalMixSupported ? "numerical" : "nominal",
    );
    if (!measured.success) return measured;
    const mixed: IAutoMovieRecoveryFeasibleCandidate<State> = measured.value;
    let acceleratedQualified: boolean = mixed.qualified;
    let correction: number[] | null = null;
    if (!mixed.qualified && used < remaining && arc.correct !== null) {
      const values: number[] | null =
        problem.constraintValues?.(mixed.state, arc.selected) ?? null;
      correction = values === null ? null : arc.correct(values);
      if (values === null) {
        arc.report.correctionAttempted = true;
        arc.report.reason = "trial-constraint-values-unavailable";
      }
      if (correction !== null) {
        const corrected: ReturnType<typeof evaluate> = evaluate(
          arc.step,
          1,
          correction,
          mixedSlope,
          "corrected",
        );
        if (!corrected.success) return corrected;
        acceleratedQualified = corrected.value.qualified;
      }
    }
    if (acceleratedQualified && used < remaining) {
      const half: ReturnType<typeof evaluate> = evaluate(
        arc.step,
        0.5,
        correction,
        mixedSlope,
        "half",
      );
      if (!half.success) return half;
    }
  }
  let amount: number = 0.5;
  let stalled: boolean = false;
  while (best.length === 0 && used < remaining) {
    if (
      amount === 0 ||
      baseline.every((value: number): boolean => amount * value === 0)
    ) {
      stalled = true;
      break;
    }
    const trial: ReturnType<typeof evaluate> = evaluate(
      baseline,
      amount,
      null,
      baselineSlope,
      "baseline",
    );
    if (!trial.success) return trial;
    amount *= 0.5;
  }
  const chosen: IAutoMovieRecoveryFeasibleCandidate<State> | null =
    best[0] ?? null;
  trials.qualifiedUnselected += Math.max(0, qualified - 1);
  const value: IAutoMovieRecoveryFeasibleTrialSelection<State> = {
    state: chosen === null ? state : chosen.state,
    cost: chosen === null ? cost : chosen.cost!,
    accepted: chosen !== null,
    iterations: used,
    stalled,
    increment: chosen?.increment ?? null,
  };
  return { success: true, value };
}
