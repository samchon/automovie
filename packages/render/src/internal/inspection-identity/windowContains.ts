import type { IContainsWindow } from "./IContainsWindow";

/**
 * Whether a half-open window owns the film second.
 */
export function windowContains(
  window: IContainsWindow,
  seconds: number,
): boolean {
  return window.from <= seconds && seconds < window.to;
}
