import {
  type IAutoMovieFilmTimeline,
  type IAutoMoviePlanProductionRenderJobProps,
  type IAutoMovieProductionRenderJobPlan,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawSubjects } from "../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawSubject } from "../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "./IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";
import { createFilmSubject } from "./internal/createFilmSubject";
import { planProductionRenderJob as planProductionRenderJobImplementation } from "./internal/planProductionRenderJob";
import { productionVisualDeliveryOccurrence as productionVisualDeliveryOccurrenceImplementation } from "./internal/productionVisualDeliveryOccurrence";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /**
   * Wrap a named film for playback, capture and delivery through the same draw
   * subject. Each mount owns a fresh scene. Placement and film readers share
   * the film's closed time interval, and shot placement keeps the original
   * shot-local second. When supplied, `readVerdicts` reads a mounted human
   * performance once across capture and delivery samples.
   */
  export function subject<VerdictSource>(
    name: string,
    film: IAutoMovieRenderFilm<VerdictSource>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): IAutoMovieRenderDrawSubject {
    return createFilmSubject(name, film, readVerdicts);
  }

  /**
   * Build the subject factory a production's `src/subjects.ts` exports. Each
   * key selects that film in any host. The optional verdict reader applies to
   * every film that supplies a human performance.
   */
  export function subjects<VerdictSource>(
    films: Readonly<Record<string, IAutoMovieRenderFilm<VerdictSource>>>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): AutoMovieRenderDrawSubjects {
    return (): Readonly<Record<string, IAutoMovieRenderDrawSubject>> =>
      Object.fromEntries(
        Object.entries(films).map(
          ([name, film]: [string, IAutoMovieRenderFilm<VerdictSource>]): [
            string,
            IAutoMovieRenderDrawSubject,
          ] => [name, subject(name, film, readVerdicts)],
        ),
      );
  }

  /** A film with no scene objects and a neutral background and camera. */
  export function empty(
    timing: Omit<IAutoMovieRenderFilm, "create">,
  ): IAutoMovieRenderFilm {
    return {
      ...timing,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => {
        const scene: THREE.Scene = new THREE.Scene();
        scene.background = new THREE.Color(0x17202c);
        const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
          45,
          (timing.width ?? 1280) / (timing.height ?? 720),
          0.1,
          100,
        );
        camera.position.set(0, 1.5, 5);
        camera.lookAt(0, 1, 0);
        return {
          scene,
          camera,
          seek: (): void => scene.updateMatrixWorld(true),
          dispose: (): void => {
            scene.clear();
          },
        };
      },
    };
  }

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
