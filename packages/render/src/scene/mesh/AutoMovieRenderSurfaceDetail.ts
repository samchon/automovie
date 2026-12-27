import type { IAutoMovieSurfaceDetail } from "@automovie/interface";

import { planSurfaceDetail } from "../../internal/surface-detail/planSurfaceDetail";

/** Screen-space surface level-of-detail planning for a camera frame. */
export namespace AutoMovieRenderSurfaceDetail {
  /** Choose the level of every surface for one frame. */
  export function plan(
    settings: IAutoMovieSurfaceDetail,
    props: IAutoMovieSurfaceDetail.IProps,
  ): IAutoMovieSurfaceDetail.IPlan {
    return planSurfaceDetail(settings, props);
  }
}
