import type { AutoMovieRenderDrawFilm } from "@automovie/render";

import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Release the transition's held layers; a placement still pending then paints
 * nothing.
 *
 * @template TRenderer The compositor's renderer.
 */
export function disposeInspectorTransition<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer,
>(transition: IInspectorTransition<TRenderer>): void {
  transition.disposed = true;
  transition.displays.dispose();
}
