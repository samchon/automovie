import type { IPrimaryFailure } from "./IPrimaryFailure";
import { appendRenderFailures } from "./appendRenderFailures";
import { throwRenderFailures } from "./throwRenderFailures";

/**
 * Attempt independent pass-state restorations before reporting any failure. A
 * primary setup failure stays first, and nested restoration aggregates are
 * flattened so no failed owned resource disappears behind another error.
 */
export function restoreRenderModeState(
  operations: readonly (() => void)[],
  primary: IPrimaryFailure,
): never;
export function restoreRenderModeState(
  operations: readonly (() => void)[],
): void;
export function restoreRenderModeState(
  operations: readonly (() => void)[],
  primary?: IPrimaryFailure,
): void {
  const failures: unknown[] = primary === undefined ? [] : [primary.error];
  for (const operation of operations) {
    try {
      operation();
    } catch (error) {
      appendRenderFailures(failures, error);
    }
  }
  throwRenderFailures(failures);
}
