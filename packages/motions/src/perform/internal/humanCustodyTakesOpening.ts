import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** The world frame at closure usually still comes from the previous carrier. */
function takesOpening(
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  takeSocket: boolean,
  takeHand: boolean,
): boolean {
  return (
    grip.bone !== undefined || (grip.mount === undefined ? takeHand : takeSocket)
  );
}

export { takesOpening as humanCustodyTakesOpening };
