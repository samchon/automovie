import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ISweptCollisionCell } from "../collision-inspection/ISweptCollisionCell";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IReadDiagnostics } from "./IReadDiagnostics";

/**
 * Film identity, production inspection sources, prepared geometry queries, the
 * mount's collision state and the one settled draw sample.
 */
export interface IInspectFilmProductionProps {
  /** The film's name, the scope of its automatic collision layer. */
  name: string;

  /** The production whose inspection sources are read. */
  production: IAutoMovieRenderFilmProduction;

  /** The prepared contact query. */
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;

  /** The mount's collision state, updated by each inspection. */
  collisions: IFilmProductionCollisionCache;

  /**
   * Output frame rate, which locates the preceding output instant; motion
   * between frames is not examined without it.
   */
  fps?: number;

  /** Where the bodies of a staged play keep still, asked only in a capture or delivery sample. */
  attentionDiagnostics?: IReadDiagnostics;

  /** Admission findings from the independently supplied film cut. */
  playbackDiagnostics?: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** What the stagings of the film did not reach, at the pictures that it concerns. */
  stagingDiagnostics?: IReadDiagnostics;

  /** What the last placement could not show of the bodies of a staged play. */
  bodyDiagnostics?: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Findings from reading Film view environment draws and instances at placement. */
  environmentDiagnostics?: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Findings from binding automatic compiled-film surface graphics at placement. */
  surfaceGraphicsDiagnostics?: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Where the bodies of the staged play that is shown touch by a statement. */
  bodyAllowances?: (
    root: Object3D,
    localSeconds?: number,
    offset?: number,
    sweeps?: readonly ISweptCollisionCell[],
    through?: number,
    stagedOnly?: boolean,
  ) => readonly IAutoMovieSceneCollision.IAllowance[];

  /** How far a drawn surface strays between two placed seconds. Absent, nothing is known of any. */
  straying?: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps["straying"];

  /**
   * Deterministic comparison-unit budget for interactive viewer samples.
   * Defaults to `sample.inspectionBudget` or `VIEWER_INSPECTION_BUDGET`.
   * Capture and delivery modes run to completion without a budget.
   */
  inspectionBudget?: number;

  /** The one settled draw sample. */
  sample: IAutoMovieRenderDrawScene.IPlacedSample;
}
