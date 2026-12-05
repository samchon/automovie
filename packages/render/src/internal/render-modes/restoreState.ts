import type { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import { restoreRenderModeState } from "./restoreRenderModeState";

/** Restore every independent mode state operation, then report failures. */
export function restoreState(
  operations: readonly (() => void)[],
  primary: AutoMovieRenderSceneResource.IPrimaryFailure,
): never;

/**
 * Restore every independent mode state operation, then throw a single failure
 * as it is, or several as one `AggregateError`.
 */
export function restoreState(operations: readonly (() => void)[]): void;

export function restoreState(
  operations: readonly (() => void)[],
  primary?: AutoMovieRenderSceneResource.IPrimaryFailure,
): void {
  if (primary === undefined) return restoreRenderModeState(operations);
  return restoreRenderModeState(operations, primary);
}
