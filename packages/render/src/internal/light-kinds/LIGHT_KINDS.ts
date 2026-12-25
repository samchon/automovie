import type { IAutoMovieLight } from "@automovie/interface";

import { AREA_LIGHT } from "./AREA_LIGHT";
import { DIRECTIONAL_LIGHT } from "./DIRECTIONAL_LIGHT";
import type { ILightKind } from "./ILightKind";
import { POINT_LIGHT } from "./POINT_LIGHT";
import { SPOT_LIGHT } from "./SPOT_LIGHT";

/** One record for each kind of light a scene can declare. */
export const LIGHT_KINDS: { readonly [Type in IAutoMovieLight["type"]]: ILightKind } = {
  directional: DIRECTIONAL_LIGHT,
  point: POINT_LIGHT,
  spot: SPOT_LIGHT,
  area: AREA_LIGHT,
};
