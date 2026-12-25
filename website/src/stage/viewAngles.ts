import {
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";

import type { NamedView } from "./NamedView";

/**
 * Where a named view stands about its subject, as the drawing library
 * publishes it.
 *
 * @param name The view.
 * @returns Its azimuth about the vertical, 0 on +Z and 90 on +X, and its
 *   elevation above the horizon, degrees.
 */
export function viewAngles(name: NamedView.Name): viewAngles.IAngles {
  const { azimuthDeg, elevationDeg }: IAutoMovieRenderViewerViewpoint =
    AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints().find(
      ({ id }: IAutoMovieRenderViewerViewpoint): boolean => id === name,
    )!;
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
