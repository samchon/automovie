import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieFilmSound,
  IAutoMovieMark,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../draw/IAutoMovieRenderDrawView";
import type { IAutoMovieRenderMotionTrailSource } from "../draw/IAutoMovieRenderMotionTrailSource";
import type { AutoMovieRenderInspection } from "../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionCamera } from "../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "../scene/inspection/IAutoMovieRenderSelectPlacedChecksContinuity";
import type { IAutoMovieRenderBodyBinding } from "../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderDrawnSource } from "./IAutoMovieRenderDrawnSource";

/**
 * A mounted film's scene, camera and exact-time performance.
 *
 * The hosts place the film by `seek`, or by `seekShot` for one shot of its
 * sequence, and read every other member right after a placement. Each reader,
 * from `optics` and `shading` to `drawn`, `beforeDraw`, `marks`, `views`
 * and the inspection sources, describes the film as last placed, the placed
 * shot at its own shot-local time, and takes the film second only to name the
 * picture.
 */
export interface IAutoMovieRenderFilmProduction {
  /** Scene the Viewer renders, owned by this mount. */
  scene: THREE.Scene;

  /** Camera the Viewer renders through; camera entities move it in `seek`. */
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;

  /**
   * Wait until the film can be placed at an output second as it will always be.
   *
   * The host waits before each `seek` and `seekShot`, with the output second,
   * so a film can draw its first pictures while it still prepares later ones.
   * Between two pictures the host places earlier seconds without waiting.
   */
  ready?(seconds: number): Promise<void>;

  /**
   * What the film draws beside the objects that `seek` places, updated in this
   * order after each placement. `AutoMovieRenderDrawnSource` makes sources of soft
   * surfaces, of surfaces at several levels and of the effects of shots, and a
   * film may write its own.
   */
  drawn?: readonly IAutoMovieRenderDrawnSource[];

  /** Supply diagnostics before inspection masks or review cameras are applied. */
  inspectPlaced?: IAutoMovieRenderDrawScene["inspectPlaced"];

  /**
   * Run further observations and drawing work on each placed scene, in this
   * order, after the film's own diagnostics and before `beforeDraw`.
   */
  placedSteps?: IAutoMovieRenderDrawScene["placedSteps"];

  /** Passes of the film's own beside the built-in ones. */
  passes?: readonly IAutoMovieRenderPass[];

  /**
   * The most each picture of the film may take. A picture over a limit is a
   * finding, which stops a delivery only where the limit says so.
   */
  costLimits?: IAutoMovieRenderDrawScene["costLimits"];

  /**
   * Supply source layers, allowances and motion cells for the placed shot.
   *
   * A `seekShot` sample supplies no `place` for interval subdivision.
   */
  inspectionLayers?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"];

  /**
   * Supply continuity expectations and checks of the film's own for the output placement.
   *
   * `AutoMovieRenderInspection.selectPlacedChecks` selects them from declared
   * tracks. The host asks once for each output placement and never for the
   * instants between two placements. What a staging states of touches and
   * passages is checked from its motion, without this request.
   */
  inspectionChecks?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => readonly IAutoMovieRenderObservePlacedSceneCheck[];

  /**
   * Supply delivery-camera requirements active for the placed shot.
   *
   * Omit subjects meant to be hidden. Pixel occlusion limits need a delivery
   * render. Side cuts warn. Near surfaces are checked only against an authored
   * limit, and a breach is an error.
   */
  inspectionCamera?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => IAutoMovieRenderFilmProduction.IInspectionCamera;

  /**
   * Judge where bodies of one staged play keep still longer than they should.
   *
   * `entryId` selects the play and `subjects` its bodies by their ids, whatever they
   * are. Seconds are those of the staging. `paths` names the scene object of each
   * subject. A capture and a delivery show the spans, which block nothing.
   *
   * What a staging did not reach is shown for every staged play without this request.
   */
  inspectionAttention?: Omit<IAutoMovieCompilerFilm.IAttention, "motion"> & {
    readonly entryId: string;
    readonly paths: Readonly<Record<string, string>>;
  };

  /**
   * Supply events on the film's clock beside those the playback's sequence
   * declares, which the film lists by itself.
   *
   * The inspector marks each on its time slider.
   */
  events?: readonly IAutoMovieRenderDrawScene.IEvent[];

  /**
   * Supply camera response after each placement for beauty and graphics.
   *
   * An outgoing transition shot supplies its own response. Omission uses the
   * renderer defaults, so the scene light must already suit the display.
   */
  optics?: (seconds: number) => IAutoMovieFilmOptics;

  /**
   * Supply indirect shading with optics for each beauty sample.
   *
   * Provide both together. Omission leaves the scene's image lighting.
   */
  shading?: (seconds: number) => IAutoMovieFilmShading;

  /**
   * Draw surface feeds after each placement and before the render pass.
   *
   * Include transition layers and sub-frame samples. Use the placed shot's
   * camera and optics. Restore the host's render target before returning.
   */
  beforeDraw?: (renderer: THREE.WebGLRenderer, seconds: number) => void;

  /** Optional source intent for the delivered media, including any soundtrack. */
  delivery?: IAutoMovieDeliveryContentAudit.IIntent;

  /**
   * Supply authored sound for delivery mixing.
   *
   * Leave `delivery.audio.path` unset when providing this list. Its lines move nobody:
   * an actor speaks by the motion of its staging.
   */
  sound?: IAutoMovieFilmSound;

  /**
   * Mix the sounds of realized events from the retained playback production.
   *
   * The sequence owns propagation and each shot supplies its own listener.
   * Leave `delivery.audio.path` unset when enabling event sound.
   */
  eventSound?: true;

  /**
   * Supply the cut, layout and motion breaks.
   *
   * Keep the reader alive through disposal. Without playback, the film
   * is one continuous shot. Without `seekShot` a transition shows the live shot
   * alone.
   */
  playback?: Pick<
    IAutoMovieRenderSelectPlacedChecksContinuity,
    "production" | "discontinuities"
  > & {
    /**
     * Supply the drawn model of each body of a play whose scene names a staging,
     * by the id of the body. Read once per play, when it is first shown.
     *
     * After each placement the host writes the bodies of the shown play and hides
     * those of the play before. A body without a model, and what a model does not
     * show, is a finding of the picture.
     *
     * The host alone moves these models and their nodes. Whatever holds them stays
     * at the origin of the world, without a turn or a scale, at every second.
     */
    readonly bodies?: (
      entryId: string,
    ) => Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>;
  };

  /**
   * Inspection mark kinds that may first appear after second zero; `marks`
   * still supplies their actual geometry at the drawn second. The film adds
   * `joint`, `bone`, `contact` and `force` for its staged plays by itself.
   */
  markKinds?: readonly string[];

  /** The font of the labels stamped on its captures, as `IAutoMovieRenderDrawScene.labelFont`. */
  labelFont?: IAutoMovieRenderDrawScene["labelFont"];

  /**
   * Optional named review cameras that the Viewer's `view` parameter selects,
   * such as a side-on view, one behind each subject or a high 45° view; each
   * places the inspection camera for the film as last placed at the drawn
   * second and leaves the film camera untouched.
   */
  views?: Readonly<
    Record<string, (seconds: number) => IAutoMovieRenderDrawView>
  >;

  /**
   * Supply authored marks for the last placed second.
   *
   * Read them immediately after placement. A request selects their kinds.
   */
  marks?: (seconds: number) => readonly IAutoMovieMark[];

  /**
   * Register what the owners of the film's motions read of its objects along a
   * trail, such as a phase, an angle or a distance from an authored route.
   */
  motionTrails?: IAutoMovieRenderMotionTrailSource;

  /**
   * Places every displayed object and the camera for an exact film second.
   *
   * The same second places everything alike for as long as the film is mounted, whatever was
   * placed before. The motion check keeps what it read of earlier instants, so a film whose
   * movement was edited has to be created anew.
   */
  seek(seconds: number): void;

  /**
   * Place the named shot at its own clock during the given film second.
   *
   * Allow shutter and trail samples in the handles. Clamp beyond shot bounds.
   * Transitions require this path and place the shown shot last.
   */
  seekShot?(shot: string, seconds: number, filmSeconds: number): void;

  /** Releases the scene's resources when the Viewer page closes. */
  dispose(): void;
}

/** The parts of a film and the camera requirements that it reports. */
export namespace IAutoMovieRenderFilmProduction {
  /**
   * What draws one body of a staging: a binding of `AutoMovieRenderBody.bind`, or
   * its player for a skin that is prepared before the film plays. Without `object`
   * its touches with other bodies are checked as if nobody had stated them. Without
   * `carrier` nothing is known of how its parts move between two frames.
   */
  export interface IStagedBody
    extends
      Pick<IAutoMovieRenderBodyPlayer, "write">,
      Partial<Pick<IAutoMovieRenderBodyBinding, "object" | "bare" | "silent" | "carrier">> {}

  /** The camera requirements of one placed sample. */
  export interface IInspectionCamera {
    /** Subjects the delivery camera must show at the sample's time. */
    readonly targets: AutoMovieRenderInspectionCamera.IObservePlacedProps["targets"];

    /**
     * Authored limit on near surfaces that belong to no required subject: a
     * `distance` in metres, or a `subjectDistanceRatio` of the subject's own
     * distance, and a `maxCoverage` fraction of the frame. Absent, the frame is
     * not checked for near surfaces.
     */
    readonly nearSurface?: AutoMovieRenderInspectionCamera.INearSurfaceLimit;
  }
}
