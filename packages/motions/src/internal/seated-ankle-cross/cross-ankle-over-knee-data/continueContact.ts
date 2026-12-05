import type { IAutoMovieMotionHumanEntryState, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * Make a full-length contact window from the support already under the
 * performer.
 */
export function continueContact(
  contact: IAutoMovieMotionHumanEntryState.ISupport,
): IAutoMovieMotionHumanContactWindow {
  return { ...contact, start: 0, end: 1 };
}
