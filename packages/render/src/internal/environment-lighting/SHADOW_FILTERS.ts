import type { IAutoMovieRenderCapabilities } from "@automovie/interface";

import type { ILightKind } from "../light-kinds/ILightKind";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";

/** Shadow filters that three.js draws, for each kind of light with a shadow. */
export const SHADOW_FILTERS: IAutoMovieRenderCapabilities["shadowFilters"] =
  Object.fromEntries(
    Object.values(LIGHT_KINDS)
      .filter(({ filters }: ILightKind): boolean => filters.length > 0)
      .map(({ type, filters }: ILightKind) => [type, [...filters]]),
  );
