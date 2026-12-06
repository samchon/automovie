import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Whether the transition's shown layer was placed by `seekShot`, off the film
 * clock.
 */
export function isInspectorTransitionByShot(
  transition: Pick<IInspectorTransition, "shown">,
): boolean {
  return transition.shown !== null && !transition.shown.live;
}
