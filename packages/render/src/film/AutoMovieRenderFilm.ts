import type {
  IAutoMovieFilmTimeline,
  IAutoMoviePlanProductionRenderJobProps,
  IAutoMovieProductionRenderJobPlan,
} from "@automovie/interface";

import type { AutoMovieRenderDrawSubjects } from "../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawSubject } from "../draw/IAutoMovieRenderDrawSubject";
import { createEmptyFilm } from "../internal/production-scheduling/createEmptyFilm";
import { findProductionVisualDeliveryOccurrence } from "../internal/production-scheduling/findProductionVisualDeliveryOccurrence";
import { planProductionJob as planProductionJobImplementation } from "../internal/production-scheduling/planProductionJob";
import { selectFilmSubject } from "../internal/production-scheduling/selectFilmSubject";
import { selectFilmSubjects } from "../internal/production-scheduling/selectFilmSubjects";
import type { IAutoMovieRenderFilm } from "./IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /**
   * Expose one film as a draw subject for playback, capture and delivery.
   *
   * Each mount owns a fresh scene. Shot placement uses its own clock.
   * A verdict reader runs once for the mounted performance.
   */
  export function subject<VerdictSource>(
    name: string,
    film: IAutoMovieRenderFilm<VerdictSource>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): IAutoMovieRenderDrawSubject {
    return selectFilmSubject(name, film, readVerdicts);
  }

  /**
   * Expose each named film through the production subject factory.
   *
   * Apply the verdict reader only to films that supply a human performance.
   */
  export function subjects<VerdictSource>(
    films: Readonly<Record<string, IAutoMovieRenderFilm<VerdictSource>>>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): AutoMovieRenderDrawSubjects {
    return selectFilmSubjects(films, readVerdicts);
  }

  /** A film with no scene objects and a neutral background and camera. */
  export function empty(
    timing: Omit<IAutoMovieRenderFilm, "create">,
  ): IAutoMovieRenderFilm {
    return createEmptyFilm(timing);
  }

  /** Name one timeline segment occurrence for visual delivery identity. */
  export function productionVisualDeliveryOccurrence(
    segment: IAutoMovieFilmTimeline["segments"][number],
    index: number,
  ): string {
    return findProductionVisualDeliveryOccurrence(segment, index);
  }

  /**
   * Plan a production edit's content-addressed render chunks and tracks.
   *
   * Default to the final tier. Split each moving deliverable into ranges of at
   * most `chunkFrames`. Chunk identities bind formats, clock, range, runtime
   * and displayed sources.
   *
   * Refuse incompatible timeline, tier, media, pass or runtime inputs.
   */
  export function planProductionJob(
    props: IAutoMoviePlanProductionRenderJobProps,
  ): IAutoMovieProductionRenderJobPlan {
    return planProductionJobImplementation(props);
  }
}
