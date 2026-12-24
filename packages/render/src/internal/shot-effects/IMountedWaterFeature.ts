import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieFluidSurface,
  IAutoMovieLowerWaterFeature,
  IAutoMovieResult,
  IAutoMovieWaterFeatureFrame,
} from "@automovie/interface";

import type { IAutoMovieRenderFluidSprayObject } from "../../scene/geometry/IAutoMovieRenderFluidSprayObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/geometry/IAutoMovieRenderFluidSurfaceObject";

/** One water feature drawn by the film host, with its prepared lowering. */
export interface IMountedWaterFeature {
  /** The engine lowering bound to the feature and its domain. */
  readonly reader: IAutoMovieCompilerReader<
    Pick<IAutoMovieLowerWaterFeature.IProps, "time">,
    IAutoMovieResult<IAutoMovieWaterFeatureFrame, IAutoMovieCompilerFinding, null>
  >;

  /** The free-surface mesh. */
  readonly surface: IAutoMovieRenderFluidSurfaceObject;

  /** The spray point cloud. */
  readonly spray: IAutoMovieRenderFluidSprayObject;

  /** The surface the mesh holds, so a repeated step is not uploaded again. */
  uploaded: IAutoMovieFluidSurface;
}
