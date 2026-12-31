import type { IAutoMovieGeometryModelSweep } from "@automovie/geometry";
import type { IAutoMovieModelSweepSample } from "@automovie/interface";

import { modelSweep } from "../internal/model-sweep/modelSweep";

/** First contact of a prescribed model transition with stationary obstacles. */
export namespace AutoMoviePhysicsModelSweep {
  /** Report missing colliders and unresolved contact through the current reader's findings. */
  export function read(
    geometry: IAutoMovieGeometryModelSweep,
  ): IAutoMovieModelSweepSample {
    return modelSweep(geometry);
  }
}
