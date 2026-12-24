import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IHandCustody } from "./IHandCustody";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/**
 * Film identity, production inspection sources, prepared geometry queries, the
 * mount's collision state, the run's verdict reader and the one settled draw
 * sample.
 */
export interface IInspectFilmProductionProps {
  /** The film's name, the scope of its automatic collision layer. */
  name: string;

  /** The production whose inspection sources are read. */
  production: IAutoMovieRenderFilmProduction<unknown>;

  /** The prepared contact query. */
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;

  /** The mount's collision state, updated by each inspection. */
  collisions: IFilmProductionCollisionCache;

  /**
   * Output frame rate, which locates the preceding output instant; motion
   * between frames is not examined without it.
   */
  fps?: number;

  /** The run's verdict reader; asked only in a capture or delivery sample. */
  verdicts?: () => IAutoMovieRenderFilmProduction.IVerdicts;

  /** Located preparation findings sampled during interactive review. */
  previewMotion?: ReturnType<typeof projectMotionDiagnostics>;

  /** Located motion diagnostics from the capture or delivery verdicts. */
  motionDiagnostics?: ReturnType<typeof projectMotionDiagnostics>;

  /** Located attention-pose warnings derived from the mounted performance. */
  attentionDiagnostics?: ReturnType<typeof projectMotionDiagnostics>;

  /** Hand contact windows projected by the retained edit. */
  custody?: IHandCustody;

  /** Admission findings from the independently supplied film cut. */
  playbackDiagnostics?: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** What the last placement could not show of the bodies of a staged play. */
  bodyDiagnostics?: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /**
   * Milliseconds that the checks of a viewer sample may take, a quarter of a
   * 60 Hz frame when absent. A capture or delivery has no limit.
   */
  milliseconds?: number;

  /** Milliseconds of a steady clock, `performance.now` when absent. */
  now?: () => number;

  /** The one settled draw sample. */
  sample: IAutoMovieRenderDrawScene.IPlacedSample;
}
