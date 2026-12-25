import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieFluidSurface,
  IAutoMovieLowerFluidFeature,
  IAutoMovieResult,
  IAutoMovieFluidFeatureFrame,
} from "@automovie/interface";

import type { IAutoMovieRenderFluidDropsObject } from "../../scene/geometry/IAutoMovieRenderFluidDropsObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/geometry/IAutoMovieRenderFluidSurfaceObject";

/** One fluid feature drawn by the film host, with its prepared lowering. */
export interface IMountedFluidFeature {
  /** The engine lowering bound to the feature and its domain. */
  readonly reader: IAutoMovieCompilerReader<
    Pick<IAutoMovieLowerFluidFeature.IProps, "time">,
    IAutoMovieResult<IAutoMovieFluidFeatureFrame, IAutoMovieCompilerFinding, null>
  >;

  /** The free-surface mesh. */
  readonly surface: IAutoMovieRenderFluidSurfaceObject;

  /** The drawn drops. */
  readonly drops: IAutoMovieRenderFluidDropsObject;

  /** The surface the mesh holds, so a repeated step is not uploaded again. */
  uploaded: IAutoMovieFluidSurface;
}
