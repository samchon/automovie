import type { IAutoMovieFilmDisplayTextureResidency } from "@automovie/interface";

import type { ITransitionDisplays } from "./ITransitionDisplays";
import { readDisplayTextureResidency } from "./readDisplayTextureResidency";

/**
 * The compositor storage the held displays keep for render-budget hosts: each
 * compositor's three RGBA8 display copies at their current extent.
 */
export function readTransitionDisplaysResidency(
  displays: Pick<ITransitionDisplays, "fade" | "dissolve">,
): IAutoMovieFilmDisplayTextureResidency[] {
  return [
    { owner: "film-fade", ...readDisplayTextureResidency(displays.fade) },
    {
      owner: "film-dissolve",
      ...readDisplayTextureResidency(displays.dissolve),
    },
  ];
}
