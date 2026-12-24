import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";

import { RecoverySolverRefusal } from "./RecoverySolverRefusal";

/**
 * Read a caught error as a stopped solve, or null when it reports a broken
 * contract, a programming error or a failure of a caller's callback.
 */
export function readRecoverySolverRefusal(
  error: unknown,
): RecoverySolverRefusal | null {
  if (error instanceof RecoverySolverRefusal) return error;
  return error instanceof AutoMovieGeometryRefusalOperations.SolverRefusal
    ? new RecoverySolverRefusal(error.termination, error.message, {
        cause: error,
      })
    : null;
}
