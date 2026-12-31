import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import type { Object3D, OrthographicCamera, PerspectiveCamera } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ISweptCollisionCell } from "../collision-inspection/ISweptCollisionCell";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";

/** The staged bodies of a film on their drawn models. */
export interface IFilmBodies {
  /** Write the bodies of the play that a placement shows, and hide those of the last one. */
  readonly place: (seconds: number, placed?: IShotEffectPlacement) => void;

  /** What the last placement could not show. */
  readonly diagnostics: () => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Where the bodies of the shown play may touch below an object, on the clock of the film. */
  readonly allowances: (
    root: Object3D,
    localSeconds?: number,
    offset?: number,
    sweeps?: readonly ISweptCollisionCell[],
    through?: number,
    stagedOnly?: boolean,
  ) => readonly IAutoMovieSceneCollision.IAllowance[];

  /**
   * How far a drawn surface strays between two placed seconds, as
   * `IPlacedSceneCollisionMotionProps.straying`. It is known for what a link of a staged body
   * carries rigidly while one play is shown.
   */
  readonly straying: (way: AutoMovieRenderInspection.IPlacedSceneCollisionWay) => number;

  /** How far each bound actor stands in its open sound, as `IAutoMovieDrawnPass.voices`. */
  readonly voices: (
    speakers: readonly IAutoMovieDialogueSpeakerBinding[],
  ) => readonly (number | null)[];

  /**
   * Bind the kinds that are asked for, and return what marks the bodies of the shown play
   * as the last placement left them.
   */
  readonly marks: (
    asks: (kind: string) => boolean,
    report?: IAutoMovieRenderDrawScene.MarkReporter,
  ) => (
    scene: Object3D,
    camera: PerspectiveCamera | OrthographicCamera,
  ) => readonly IAutoMovieMark[];
}
