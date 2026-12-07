import type { IAutoMovieMotionHumanPerformanceSoft } from "@automovie/interface";

/** Choose the clamped film-time interval in a recorded soft solve. */
export function prepareHumanSoftTrajectorySample<Result>(
  { steps, dt }: IAutoMovieMotionHumanPerformanceSoft.ISolved,
  read: (first: Float64Array, next: Float64Array, share: number) => Result,
): (t: number) => Result {
  const last: number = steps.length - 1;
  return (t: number): Result => {
    const place: number = Math.max(0, Math.min(last, t / dt));
    const step: number = Math.floor(place);
    return read(steps[step]!, steps[Math.min(last, step + 1)]!, place - step);
  };
}
