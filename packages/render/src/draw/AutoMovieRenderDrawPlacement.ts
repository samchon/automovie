import type {
  IAutoMovieConstraintError,
  IAutoMovieDrawCall,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionViewNamed,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { IDrawPlacement } from "../internal/draw-session/IDrawPlacement";
import { createDrawPlacement } from "../internal/draw-session/createDrawPlacement";
import { frameDrawPlacement } from "../internal/draw-session/frameDrawPlacement";
import { inspectDrawPlacement } from "../internal/draw-session/inspectDrawPlacement";
import { replaceDrawInspection } from "../internal/draw-session/replaceDrawInspection";
import { restoreDrawPlacement } from "../internal/draw-session/restoreDrawPlacement";
import type { IAutoMovieRenderInspectionHandle } from "../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderSectionRenderer } from "../scene/inspection/IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderViewerSubjectBounds } from "../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import type { AutoMovieRenderDraw } from "./AutoMovieRenderDraw";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderReplaceDrawInspectionProps } from "./IAutoMovieRenderReplaceDrawInspectionProps";

/**
 * The draw page's placement of its subject: the current inspection and the framing
 * boxes of fitted views.
 *
 * Every placement it makes is a shot planned by
 * `AutoMovieRenderDraw.planPicture` and placed on its own entry clock by
 * `placeDrawLayer`: the drawn second and each framing or trail time as the shot
 * its own picture shows. Trail segments stop at a change in the displayed
 * playback entry.
 *
 * `inspect` ends the current inspection before placement, so a subject may
 * replace its objects during a seek, samples all `trail` patterns of the
 * request in one pass, places the drawn second, calls the caller's observation
 * of the settled scene and binds a fresh inspection to the resulting objects
 * with their current marks and sampled trails. `frame` places and inspects each
 * framing second of a fitted view and frames the union of what the inspection
 * leaves drawn, or its focus, measured once per view text, selection and span
 * of seconds. `restore` ends the current inspection before the host places the
 * scene itself.
 */
export class AutoMovieRenderDrawPlacement {
  /**
   * Restore the prior inspection, place the current subject, and inspect the
   * graph that placement produced.
   */
  public static replaceInspection(
    props: IAutoMovieRenderReplaceDrawInspectionProps,
  ): Promise<IAutoMovieRenderInspectionHandle> {
    return replaceDrawInspection(props);
  }

  /** The placement this class operates on. */
  private readonly placement_: IDrawPlacement;

  /**
   * Hold the subject, its name, which a refused plan names, and the renderer
   * the inspection measures with.
   */
  public constructor(
    name: string,
    scene: IAutoMovieRenderDrawScene,
    renderer: IAutoMovieRenderSectionRenderer,
  ) {
    this.placement_ = createDrawPlacement(name, scene, renderer);
  }

  /** End the current inspection before the host places the scene itself. */
  public restore(): void {
    restoreDrawPlacement(this.placement_);
  }

  /**
   * Place the shot the picture at `seconds` shows, its trails included, and
   * bind a fresh inspection of `request`, calling `onPlaced` on the settled
   * scene with its placed entry before the inspection changes it. An observer
   * that visits other seconds calls `forget`, so that no later call takes them
   * for this placement. `onTrails` receives the samples used for the marks when
   * the request finds a trail. Pass the picture's admitted `preparedPlacement`
   * when a compositor has already planned this second. Otherwise a refused
   * plan rejects before placement. `onMarkFindings` receives this selection's
   * binding and sample findings after the placement.
   */
  public inspect(
    request: IAutoMovieInspectionRequest,
    seconds: number,
    onPlaced?: (
      placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
      forget: () => void,
    ) => void,
    onTrails?: (trails: readonly IAutoMovieInspectionTrail[]) => void,
    preparedPlacement?: AutoMovieRenderDraw.IPlanPicture["placed"],
    onMarkFindings?: IAutoMovieRenderDrawScene.MarkReporter,
  ): Promise<IAutoMovieRenderInspectionHandle> {
    return inspectDrawPlacement(
      this.placement_,
      request,
      seconds,
      onPlaced,
      onTrails,
      preparedPlacement,
      onMarkFindings,
    );
  }

  /**
   * The framing box of a fitted view over the call's seconds. A focus that frames
   * nothing is told to `onFindings`, and the box holds all that is drawn.
   */
  public frame(
    call: IAutoMovieDrawCall,
    view: IAutoMovieInspectionViewNamed,
    onFindings?: (findings: readonly IAutoMovieConstraintError[]) => void,
  ): Promise<IAutoMovieRenderViewerSubjectBounds | null> {
    return frameDrawPlacement(this.placement_, call, view, onFindings);
  }
}
