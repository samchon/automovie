import type { IAutoMovieModel } from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";

/** The runtime ID selects clips and texture bindings. Other aliases share their source. */
export type TierSource = IAutoMovieModel | IAutoMovieRenderModelObject | string;
