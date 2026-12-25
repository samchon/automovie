import type {
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSurfaceDetail,
} from "@automovie/interface";

import { captureSurfaceLayers } from "../internal/soft-surface/captureSurfaceLayers";
import { prepareSurfaceReader } from "../internal/soft-surface/prepareSurfaceReader";
import type { IAutoMovieRenderSurfaces } from "./IAutoMovieRenderSurfaces";

/** Supply the same world-space surfaces to a film and to a preview. */
export namespace AutoMovieRenderSurface {
  /** A recorded surface, such as a sail or a coat, and its finish. */
  export interface ILayer extends Pick<IAutoMovieGarmentLayer, "finish"> {
    /** The recorded motion of the surface, whose material is the finish's id. */
    readonly history: Pick<IAutoMovieGarmentHistory, "subject" | "material"> & {
      /** The surface at a second, or null where nothing is recorded. */
      readonly sample: (
        t: number,
      ) => Pick<IAutoMovieGarmentHistory.IFrame, "time" | "surface"> | null;
    };
  }

  /** Recorded surfaces that are drawn together at one level. */
  export interface ILevelProps extends IAutoMovieSurfaceDetail.ILevel {
    /** Supply the records. Called once, when the level is first shown. */
    readonly layers: () => readonly AutoMovieRenderSurface.ILayer[];
  }

  /** Reads the surfaces of a second, and says what it lacked. */
  export interface IReader {
    /** Every surface that is recorded at this second. */
    (t: number): readonly IAutoMovieRenderSoftPropFrame[];

    /** What the last reading left out or drew otherwise than it was asked for. */
    readonly faults: readonly string[];
  }

  /** Read each layer from its record. One without a surface is left out and named. */
  export function prepare(
    layers: readonly AutoMovieRenderSurface.ILayer[],
  ): AutoMovieRenderSurface.IReader {
    return prepareSurfaceReader(layers);
  }

  /**
   * Make one level of a source of a film's `surfaces` from recorded surfaces. What
   * the picture lacks of them is named with it.
   */
  export function level(
    { id, drift, layers }: ILevelProps,
  ): IAutoMovieRenderSurfaces.ILevel {
    return {
      id,
      drift,
      open: (tell): IAutoMovieRenderSurfaces.IRead =>
        captureSurfaceLayers(layers(), tell),
    };
  }
}
