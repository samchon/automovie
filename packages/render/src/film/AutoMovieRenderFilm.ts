import {
  type IAutoMovieFilmTimeline,
  type IAutoMoviePlanProductionRenderJobProps,
  type IAutoMovieProductionRenderJobPlan,
} from "@automovie/interface";

import { planProductionRenderJob as planProductionRenderJobImplementation } from "./internal/planProductionRenderJob";
import { productionVisualDeliveryOccurrence as productionVisualDeliveryOccurrenceImplementation } from "./internal/productionVisualDeliveryOccurrence";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /** Name one timeline segment occurrence for visual delivery identity. */
  export function productionVisualDeliveryOccurrence(
    segment: IAutoMovieFilmTimeline["segments"][number],
    index: number,
  ): string {
    return productionVisualDeliveryOccurrenceImplementation(segment, index);
  }

  /**
   * Plan the content-addressed render chunks and publication tracks of one
   * production edit at one tier.
   *
   * The tier, which defaults to final, decimates the timeline by `frameStep`
   * and projects the raster; output frames are partitioned into ranges of at
   * most `chunkFrames`, and every feature and guide-pass deliverable gets one
   * chunk per range, in declaration order. A feature renders `beauty`; a
   * guide-pass deliverable renders its declared `pass`, or, for a legacy record
   * without one, the single pass in `guidePasses`, which defaults to `pose`.
   * Each chunk id digests the edit, effect digests, tier, frame formats, range,
   * pass, runtime identity and the source digest of every shot the range
   * shows.
   *
   * Throws when `chunkFrames` is not a positive safe integer; a runtime,
   * compile or source digest is malformed or missing; the tier is inadmissible
   * or its raster is odd; the timeline's id, frame rate or runtime differs from
   * the production's, or its length is not a multiple of `frameStep`; the
   * effect runtimes are not exactly the timeline's current population for this
   * production, as an `AutoMovieEngineFilmEffectRuntimeError`; an audio asset
   * is invalid or a cue's asset is missing or holds another sample count; or a
   * guide pass is unknown or not single. The inputs are not changed.
   *
   * Current maintained callers are planner tests. This function does not
   * execute a render, authenticate supplied runtime or source digests, or
   * establish stored-plan currentness for an application scheduler.
   */
  export function planProductionJob(
    props: IAutoMoviePlanProductionRenderJobProps,
  ): IAutoMovieProductionRenderJobPlan {
    return planProductionRenderJobImplementation(props);
  }
}
