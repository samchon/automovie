import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

/**
 * The time drawn around an event when none is asked: a quarter of a second, so
 * an event shows its approach, the instant and its release at any frame rate.
 * At 24 frames a second these are the three consecutive frames on each side
 * that `capture.md` asks for around every contact, cut and join.
 */
export const CAPTURE_PLAN_DEFAULT_WINDOW: IAutoMovieCapturePlanRequest.IDuration =
  { seconds: 0.25 };
