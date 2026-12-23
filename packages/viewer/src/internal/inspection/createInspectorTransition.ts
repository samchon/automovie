import { AutoMovieRenderTransitionDisplays } from "@automovie/render";

import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Create a transition that holds no layer and composites nothing.
 */
export function createInspectorTransition(): IInspectorTransition {
  return {
    displays: new AutoMovieRenderTransitionDisplays(),
    composition: null,
    shown: null,
    alone: null,
    compositor: null,
    disposed: false,
  };
}
