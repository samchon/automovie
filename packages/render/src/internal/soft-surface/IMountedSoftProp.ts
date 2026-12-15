import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";

/** The mounted mesh and the topology of its last visible cord frame. */
export interface IMountedSoftProp {
  /** The mounted soft-body projection. */
  projection: IAutoMovieRenderSoftBodyObject;

  /** The topology of the last visible cord frame, if any was drawn. */
  topology: ISoftPropCordTopology | undefined;
}
