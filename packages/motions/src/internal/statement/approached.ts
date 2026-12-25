import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";

/** The begin of a relation to which the free end comes from a moment on. */
export function approached(
  begin: IAutoMovieMotionJoin["begin"],
  from: IAutoMovieInstantReference,
): NonNullable<IAutoMovieMotionJoin["begin"]> {
  return { over: 0, ...begin, approach: { from, ...begin?.approach } };
}
