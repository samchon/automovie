import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Tracks draw scenes created by `selectFilmSubject` with purely compiler-driven
 * production playback and no custom non-production hooks (`beforeDraw`, custom
 * `marks`, `views`, `labelFont`, `sound`, custom `placedSteps`, `drawn`,
 * `optics`, `shading`, `ready`, `passes`, `events` or `motionTrails`).
 *
 * `describeDrawScene` keeps `schedule.frameDependencies` intact only for scenes
 * certified here, and downgrades all other scenes to `complete: false` so Host
 * falls back to broad invalidation (#8001).
 */
export const PURE_COMPILER_DRAW_SCENES: WeakSet<IAutoMovieRenderDrawScene> =
  new WeakSet();
