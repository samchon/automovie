import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";

/** Optional colours, presentation and contact profile of a polygon drawing. */
export interface IBuildHumanPolygonOptions {
  /**
   * RGB hex overrides for matching emitted parts; omitted parts retain clay.
   */
  partColors?: Readonly<Record<string, number>>;
  /**
   * Source pose, actor frame and authored polygon cues for optional
   * time-based drawing.
   */
  presentation?: AutoMovieRenderHumanPolygon.IPresentation;
  /**
   * The body's contact profile, whose never-colliding segment pairs the
   * drawing declares for the placed-scene collision check
   * (`declareHumanPolygonBody`).
   */
  profile?: IAutoMoviePhysicalProfile;
}
