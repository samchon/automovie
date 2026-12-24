import type {
  IAutoMovieActingRhythmError,
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieContactReceipt,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDialogueMouths,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieFilmSound,
  IAutoMovieFluidDomain,
  IAutoMovieGarmentDetail,
  IAutoMovieGarmentLayer,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieMotionError,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSupportWrench,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieWaterFeature,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../draw/IAutoMovieRenderDrawView";
import type { IAutoMovieRenderMotionTrailSource } from "../draw/IAutoMovieRenderMotionTrailSource";
import type { AutoMovieRenderInspection } from "../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionCamera } from "../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "../scene/inspection/IAutoMovieRenderSelectPlacedChecksContinuity";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "../scene/inspection/IAutoMovieRenderSelectPlacedChecksProps";
import type { IAutoMovieRenderMaterialLibrary } from "../scene/material/IAutoMovieRenderMaterialLibrary";
import type { IAutoMovieRenderBodyBinding } from "../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyPlayer } from "../scene/mesh/IAutoMovieRenderBodyPlayer";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";

/**
 * A mounted film's scene, camera and exact-time performance.
 *
 * The hosts place the film by `seek`, or by `seekShot` for one shot of its
 * sequence, and read every other member right after a placement. Each reader,
 * from `optics` and `shading` to `softPropsAt`, `beforeDraw`, `marks`, `views`
 * and the inspection sources, describes the film as last placed, the placed
 * shot at its own shot-local time, and takes the film second only to name the
 * picture; only the dialogue mouths follow the film second.
 */
export interface IAutoMovieRenderFilmProduction<VerdictSource = never> {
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

  /** Supply soft prop surfaces after the placement, using its output second. */
  softPropsAt?: (seconds: number) => readonly IAutoMovieRenderSoftPropFrame[];

  /**
   * Supply worn garments at several levels, drawn beside `softPropsAt`.
   *
   * `detail` limits how far a level may depart from the full cloth on the
   * delivered picture and how soon it may change. The level depends on the
   * second alone, so playback, a seek, a part of a delivery and another frame
   * rate show the same cloth. The delivery window that `create` leaves on the
   * camera is part of the picture. Requires `playback`.
   */
  garments?: IAutoMovieRenderFilmProduction.IGarments;

  /**
   * Declare each shot's particle effects and water features by shot id.
   *
   * The host builds every one once into `scene` and, after each placement,
   * samples the placed shot's at its shot-local second through `camera`,
   * hiding every other shot's. `seekShot` names the shot and its second;
   * `seek` takes them from the playback entry on screen, and without
   * `playback` it samples every declared shot at the film second.
   */
  shotEffects?: Readonly<
    Record<string, IAutoMovieRenderFilmProduction.IShotEffects>
  >;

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
   * Supply source layers, allowances and motion cells for the placed shot.
   *
   * A `seekShot` sample supplies no `place` for interval subdivision.
   */
  inspectionLayers?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"];

  /**
   * Supply support, grip, custody and continuity expectations for the output placement.
   *
   * `AutoMovieRenderInspection.selectPlacedChecks` selects them from authored
   * windows. The host asks once for each output placement and never for the
   * instants between two placements, which read `contactRoles`.
   */
  inspectionChecks?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => readonly IAutoMovieRenderObservePlacedSceneCheck[];

  /**
   * State the support and grip windows on the film clock.
   *
   * Collision checks between two output placements permit the contact of the
   * windows open at each instant. Give the windows that `inspectionChecks`
   * selects from. Without them, those instants keep the contacts of the output
   * placement.
   */
  contactRoles?: Pick<
    IAutoMovieRenderSelectPlacedChecksProps,
    "supports" | "grips"
  >;

  /**
   * Supply delivery-camera requirements active for the placed shot.
   *
   * Omit subjects meant to be hidden. Pixel occlusion limits need a delivery
   * render. Side cuts warn. Without an authored near-surface limit, coverage
   * above half the frame within 1 metre warns. An authored limit makes a
   * breach an error.
   */
  inspectionCamera?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => IAutoMovieRenderFilmProduction.IInspectionCamera;

  /**
   * Supply the mounted performance once when its findings are requested.
   *
   * The interactive Viewer reads preparation findings through its reader.
   * Capture and delivery read full verdicts. A confirmed violation blocks delivery.
   */
  humanPerformance?: () => VerdictSource;

  /**
   * Bind holds and optional editorial observations to one retained play.
   *
   * An entry id selects the original motion of a play from playback: its staging, or
   * its performance. The subjects of a staged play are the ids of its bodies, and
   * `period` is not needed there, because nothing between two seconds is missed. A
   * standalone reader must already use the displayed film clock. Paths name scene
   * objects.
   *
   * What a staging did not reach is shown for every staged play without this request.
   */
  inspectionPerformance?: {
    readonly source: { readonly entryId: string } | { readonly performance: IAutoMoviePerformanceReader };
    readonly paths: Readonly<Record<string, string>>;
    readonly attention?: Omit<IAutoMovieCompilerFilm.IAttention, "performance">;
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
   * Leave `delivery.audio.path` unset when providing this list.
   */
  sound?: IAutoMovieFilmSound;

  /**
   * Mix realized events and footfalls from the retained playback production.
   *
   * The sequence owns propagation and each shot supplies its own listener.
   * Leave `delivery.audio.path` unset when enabling event sound.
   */
  eventSound?: true;

  /**
   * Accept rendered dialogue mouths once before capture or delivery.
   *
   * Read jaw, or visemes with their voice effort, at the film second during
   * each placement. Layer them over the authored expression. The interactive inspector supplies no track.
   */
  speak?: (mouths: IAutoMovieDialogueMouths) => void;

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
     */
    readonly bodies?: (
      entryId: string,
    ) => Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>;
  };

  /**
   * Inspection mark kinds that may first appear after second zero; `marks`
   * still supplies their actual geometry at the drawn second.
   */
  markKinds?: readonly string[];

  /**
   * Optional physical review source: the film mark draws its bodies'
   * skeleton, its contact forces and, when supplied, its support allocation as
   * `joint`, `bone`, `contact`, `support/allocated` and `support/shortfall`
   * marks.
   */
  performance?: {
    /** Scene ids and profiles for the displayed bodies. */
    bodies: { id: string; profile: IAutoMoviePhysicalProfile }[];
    /** Exact world state used by the current displayed frame. */
    frame: () => IAutoMoviePhysicalFrame;
    /**
     * Actual geometric or solved contact episodes. A supplied history and all
     * its records stay immutable for the mount. A reader supplies the episodes
     * of the current placement and may update or reuse its records.
     */
    contacts:
      | readonly IAutoMovieContactReceipt[]
      | (() => readonly IAutoMovieContactReceipt[]);
    /**
     * Optional ownership history of the same physics cache or playback, which
     * tells the dynamic bodies a contact must reach from static and kinematic
     * ones. A supplied history and its records stay immutable for the mount,
     * while a reader supplies the current placement's history. Absent, no
     * contact is flagged as unfelt.
     */
    ownership?:
      | readonly IAutoMoviePhysicalOwnershipEvent[]
      | (() => readonly IAutoMoviePhysicalOwnershipEvent[]);
    /**
     * Optional support wrenches of the same physics cache or playback, with the
     * cache step each governs in seconds (the reciprocal of its rate). A
     * supplied history, including its interval and records, stays immutable for
     * the mount. A reader supplies the current placement's wrenches and step.
     * Absent, no support marks exist.
     */
    supports?:
      | IAutoMovieRenderFilmProduction.ISupportHistory
      | (() => IAutoMovieRenderFilmProduction.ISupportHistory);
    /**
     * Inspection vector length per newton of contact step-mean force or support
     * force.
     */
    metresPerNewton: number;
    /**
     * Optional longest contact arrow, metres, such as the height the camera
     * frames around a body; a longer one, as an impact's, is drawn at this
     * length as a `contact/clamped` mark whose label states the clamp. Absent,
     * contact arrows keep their scaled length.
     */
    maximumArrowLength?: number;
  };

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

  /** Places every displayed object and the camera for an exact film second. */
  seek(seconds: number): void;

  /**
   * Place the named shot at its own clock during the given film second.
   *
   * Read dialogue mouths on the film clock and other state on the shot clock.
   * Allow shutter and trail samples in the handles. Clamp beyond shot bounds.
   * Transitions require this path and place the shown shot last.
   */
  seekShot?(shot: string, seconds: number, filmSeconds: number): void;

  /** Releases the scene's resources when the Viewer page closes. */
  dispose(): void;
}

/** The support, verdict and camera records a film reports. */
export namespace IAutoMovieRenderFilmProduction {
  /**
   * What draws one body of a staging: a binding of `AutoMovieRenderBody.bind`, or
   * its player for a skin that is prepared before the film plays. Without `object`
   * its touches with other bodies are checked as if nobody had stated them.
   */
  export interface IStagedBody
    extends
      Pick<IAutoMovieRenderBodyPlayer, "write">,
      Partial<Pick<IAutoMovieRenderBodyBinding, "object" | "bare" | "silent">> {}

  /** The film's worn garments and the rule that chooses their levels. */
  export interface IGarments {
    /** Limits of the choice. The levels come from the wearers. */
    readonly detail: Omit<IAutoMovieGarmentDetail, "levels">;

    /**
     * Production seconds from one choice of the levels to the next, counted from
     * the start of each play. A level holds between two choices, so for an interval
     * longer than `lookahead`, or none, the lookahead is taken and named.
     */
    readonly interval: number;

    /**
     * The wearers of one play by its entry id, read when it is first shown.
     * `AutoMovieRenderGarment.wearer` makes one from certified levels.
     */
    readonly wearers: (
      entryId: string,
    ) => readonly IAutoMovieRenderFilmProduction.IWearer[];
  }

  /** One wearer in one play. */
  export interface IWearer extends Pick<
    IAutoMovieGarmentDetail.IActor,
    "actor" | "priority"
  > {
    /** From the finest to the coarsest. The first one is the full cloth. */
    readonly levels: readonly IAutoMovieRenderFilmProduction.IGarmentLevel[];

    /**
     * World xyz of the full cloth's particles, one packed list per garment, at a
     * second of the play's performance clock. They bound the cloth for a choice
     * without a surface being drawn.
     */
    readonly positions: (
      filmSecond: number,
      tell?: IAutoMovieRenderFilmProduction.ITellGarment,
    ) => readonly (readonly number[])[];
  }

  /**
   * One level of everything that a wearer has on. Its `drift` is the largest
   * certified drift among the garments.
   */
  export interface IGarmentLevel extends IAutoMovieGarmentDetail.ILevel {
    /**
     * Supply the garments solved at this level on the play's performance clock.
     * Called once, when the level is first shown.
     */
    readonly layers: (
      tell?: IAutoMovieRenderFilmProduction.ITellGarment,
    ) => readonly IAutoMovieGarmentLayer[];
  }

  /** Name a garment that is left out, and why. The film shows it with the picture. */
  export interface ITellGarment {
    (garment: string, reason: string): void;
  }

  /**
   * One shot's compiled effects and water features, with the field names of
   * `IAutoMovieCompiledShotSource`.
   */
  export interface IShotEffects {
    /** Effect streams on the shot clock from `materializeCompiledEffects`. */
    readonly effects?: readonly IAutoMovieCompiledEffect[];

    /** The admitted fluid domains that `waterFeatures` bind. */
    readonly fluidDomains?: readonly IAutoMovieFluidDomain[];

    /**
     * Admitted water features, each drawn as its domain's free surface and
     * spray at the shot second.
     */
    readonly waterFeatures?: readonly IAutoMovieWaterFeature[];

    /**
     * The shot's material library, which resolves every material that a water
     * feature or an effect names; a feature naming none uses the default water
     * material.
     */
    readonly materials?: Pick<IAutoMovieRenderMaterialLibrary, "resolve">;
  }

  /** Support records and the duration in seconds each measurement governs. */
  export interface ISupportHistory {
    /** The support wrenches in the film's world and clock. */
    readonly wrenches: readonly IAutoMoviePhysicalSupportWrench[];

    /** The duration covered by each cache step, in seconds. */
    readonly interval: number;
  }

  /** The whole-performance findings and coverage shared by inspection samples. */
  export interface IVerdicts extends Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > {
    /** Recoverable motion refusals and acting warnings on the film clock. */
    motionDiagnostics?: readonly (IAutoMovieMotionError | IAutoMovieActingRhythmError | IAutoMovieConstraintError)[];
  }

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
