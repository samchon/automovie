import type { IPrimaryFailure } from "../../render-modes/IPrimaryFailure";
import { appendRenderFailures } from "../../render-modes/appendRenderFailures";
import { restoreRenderModeState } from "../../render-modes/restoreRenderModeState";

/**
 * Playwright serializes a thrown Error's name, message and stack but omits
 * AggregateError.errors. Send those causes with the readings before rethrowing.
 */
export function finishRenderCoverage(
  cleanup: readonly (() => void)[],
  primary: IPrimaryFailure | undefined,
  report: ((line: string) => void) | undefined,
  differences: readonly string[],
): void {
  try {
    if (primary !== undefined) restoreRenderModeState(cleanup, primary);
    restoreRenderModeState(cleanup);
  } catch (error) {
    if (report !== undefined) {
      // Cleanup can append findings after the first exception. The host
      // receives no return value on this path, even for a plain Error.
      for (const difference of differences) {
        try {
          report("difference " + difference);
        } catch {
          throw error;
        }
      }
    }
    if (report !== undefined && error instanceof AggregateError) {
      const failures: unknown[] = [];
      appendRenderFailures(failures, error);
      for (const [index, cause] of failures.entries()) {
        let detail: string;
        try {
          detail = cause instanceof Error
            ? JSON.stringify({ name: cause.name, message: cause.message, stack: cause.stack })
            : String(cause);
        } catch {
          detail = "Unprintable failure";
        }
        try {
          report("cause " + (index + 1) + " " + detail);
        } catch {
          // A failed diagnostic sink cannot replace the draw or cleanup failure.
          break;
        }
      }
    }
    throw error;
  }
}
