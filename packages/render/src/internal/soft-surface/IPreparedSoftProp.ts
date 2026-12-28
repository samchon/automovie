import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";

/** One admitted frame and its drawable cord, when present. */
export interface IPreparedSoftProp {
  /** The admitted frame. */
  frame: IAutoMovieRenderSoftPropFrame;

  /** The frame's drawable cord, or null when it has none. */
  cord: ISoftPropCordSurface | null;

  /** Why a line was refused. A collapsed line has no fault. */
  fault: string | null;
}
