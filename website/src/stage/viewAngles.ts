import {
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";

import type { NamedView } from "./NamedView";

let views: Map<string, IAutoMovieRenderViewerViewpoint> | undefined;

/**
 * Where a named view stands about its subject, as the drawing library
 * publishes it.
 *
 * @param name The view.
 * @returns Its azimuth about the vertical, 0 on +Z and 90 on +X, and its
 *   elevation above the horizon, degrees.
 */
export function viewAngles(name: NamedView.Name): viewAngles.IAngles {
  if (!views) {
    views = new Map();
    for (const view of AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints())
      views.set(view.id, view);
  }
  const { azimuthDeg, elevationDeg } = views.get(name)!;
  return { azimuth: azimuthDeg, elevation: elevationDeg };
}
export namespace viewAngles {
  /** Where a view stands, degrees. */
  export interface IAngles {
    /** About the vertical, 0 on +Z and 90 on +X. */
    azimuth: number;

    /** Above the horizon. */
    elevation: number;
  }
}
