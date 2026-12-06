import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Release the transition's held layers; a placement still pending then paints
 * nothing.
 */
export function disposeInspectorTransition(
  transition: IInspectorTransition,
): void {
  transition.disposed = true;
  transition.displays.dispose();
}
