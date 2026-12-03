import type {
  IAutoMovieContactReceipt,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDialogueMouths,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieFilmSound,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMoviePathLocomotion,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSupportWrench,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieShot,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../draw/IAutoMovieRenderDrawView";
import type { AutoMovieRenderInspection } from "../scene/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionCamera } from "../scene/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../scene/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "../scene/IAutoMovieRenderSelectPlacedChecksContinuity";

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
  camera: THREE.PerspectiveCamera;

  /**
   * Soft prop surfaces of the film as last placed, read right after each
   * placement, `seekShot`'s included, with the film second. Absent leaves all
   * object placement with the film.
   */
  softPropsAt?: (seconds: number) => readonly IAutoMovieRenderSoftPropFrame[];

  /**
   * Additional authored diagnostics for the settled film as last placed, read
   * before inspection masks or review cameras.
   */
  inspectPlaced?: IAutoMovieRenderDrawScene["inspectPlaced"];

  /**
   * Optional source-owned shot layers, exemptions and motion cells for the
   * settled collision scene, the shot last placed. A sample placed by
   * `seekShot` offers no `place`, so its motion between frames is not
   * subdivided.
   */
  inspectionLayers?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"];

  /**
   * Independent support, grip, custody and continuity expectations for the
   * settled film as last placed.
   */
  inspectionChecks?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => readonly IAutoMovieRenderObservePlacedSceneCheck[];

  /**
   * Subjects the shot last placed requires the delivery camera to show at its
   * placed time: in a transition's first half, the outgoing shot `seekShot`
   * placed.
   *
   * Return only the requirements active then: leaving a subject out before its
   * intended entry, or while the shot means it to be hidden, is how a shot
   * allows off-screen or obscured action. Each returned subject is checked
   * against the delivery projection, crop and aspect for leaving the frame,
   * lying wholly before the near or past the far plane, being cut by the near
   * plane and, as a warning that never blocks delivery, being cut by a side of
   * the frame, with an actor framed by its current pose. `maxOcclusionRatio`
   * adds a pixel-occlusion limit that only the delivery render measures. While
   * any subject is required, the frame also warns when surfaces nearer than 1 m
   * that belong to no required subject cover more than half of it, such as a
   * wall the camera faces at close range. Return `nearSurface` to author that
   * limit for the sample instead: its `distance` in metres and its largest
   * `maxCoverage` fraction then make the check required and a breach an error.
   */
  inspectionCamera?: (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => IAutoMovieRenderFilmProduction.IInspectionCamera;

  /**
   * The film's human performance and the entity path of each performer, so a
   * capture or a delivery reads its physical bounds as inspection findings.
   *
   * The film adapter asks for it once per capture or delivery run and never in
   * the interactive Viewer, since the report judges the whole performance. A
   * confirmed bound violation then blocks delivery. Absent, the film reports no
   * verdict findings or coverage.
   */
  humanPerformance?: () => VerdictSource;

  /**
   * The film's camera response as last placed: exposure in EV100, white
   * balance, tone curve, glare and the adopted grade as ASC CDL values. Read
   * right after each placement, before each beauty picture of the Viewer, a
   * capture or the delivered video and before each `graphics` plate, so a
   * transition's outgoing tail, placed by `seekShot`, takes its own exposure,
   * white balance and focus. Absent draws the scene light straight to the
   * display under the renderer's default curve, which suits only light values
   * already scaled to the display.
   */
  optics?: (seconds: number) => IAutoMovieFilmOptics;

  /**
   * The film's indirect shading as last placed: the ambient occlusion of
   * indirect light around each visible point and one diffuse bounce from probes
   * baked over the static set. Read beside `optics` before each beauty picture,
   * and after each sub-frame sample's own placement when `optics` sets
   * `samples`; a member without `optics` is refused. Absent leaves indirect
   * light as the scene's image lighting gives it.
   */
  shading?: (seconds: number) => IAutoMovieFilmShading;

  /**
   * Render-target work for the film as last placed, run on the host's renderer
   * right after each placement, a transition shot's and a sub-frame sample's
   * included, before each picture of the Viewer, a capture or the delivered
   * video: draw the placed shot's surface feeds with `renderFeeds` of the
   * surface graphics `prepareSurfaceGraphics` returned, resolving each feed
   * camera by id and passing the film's `optics` for the same placement, so a
   * screen shows an exposed picture rather than raw scene light. It must leave
   * the renderer's render target as it found it. Absent, no feed is drawn and a
   * feed layer shows an empty target.
   */
  beforeDraw?: (renderer: THREE.WebGLRenderer, seconds: number) => void;

  /** Optional source intent for the delivered media, including any soundtrack. */
  delivery?: IAutoMovieDeliveryContentAudit.IIntent;

  /**
   * Optional adopted sound: lines with their receipts, cues, speaker bindings
   * and score ducking, which `pnpm run render` mixes into the delivered
   * soundtrack; a film with a sound list leaves `delivery.audio.path` unset.
   */
  sound?: IAutoMovieFilmSound;

  /**
   * Takes the dialogue mouths of `sound`'s lines, handed once before the first
   * frame by the capture and the render. Keep them, and in `seek` and
   * `seekShot` read each speaking actor's mouth at the film second placed:
   * `jaw(actor, seconds)` as the jaw opening of a Human or polygon man, or
   * `visemes(actor, seconds)` for `applyExpression` on a VRM or imported model,
   * layered over the authored expression. The render measures the lip sync of
   * each phoneme-driven line whose actor the film moved by `visemes`, on the
   * mouths read here. Absent, no mouth follows the sound. The inspector hands
   * none and shows the authored mouth.
   */
  speak?: (mouths: IAutoMovieDialogueMouths) => void;

  /**
   * The film's cut, layout and declared breaks, so motion is never examined
   * across a cut or break, and whose sequence's transitions every film picture
   * draws through `seekShot`, as it places a shutter sample before an entry's
   * start. Supply the shots used to approve the cut when played interaction
   * cues are available. A playback without shots still draws its sequence.
   * Absent playback treats the whole film as one continuous shot.
   */
  playback?: Pick<
    IAutoMovieRenderSelectPlacedChecksContinuity,
    "sequence" | "timeline" | "discontinuities"
  > & {
    /** The shots used to approve the cut and place cues on its output clock. */
    readonly shots?: readonly IAutoMovieShot[];
  };

  /**
   * Inspection mark kinds that may first appear after second zero; `marks`
   * still supplies their actual geometry at the drawn second.
   */
  markKinds?: readonly string[];

  /**
   * Optional physical review source: `markFilmProduction` draws its bodies'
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
   * Optional inspection marks of the film at an exact second: what its owners
   * locate, such as the construction curves of its built forms from
   * `markConstructionCurves`. They are drawn only when an inspection's `marks`
   * parameter names their kinds, in the Viewer and in a capture alike, and are
   * asked for right after the drawn second's last placement, the shot the
   * picture shows most of, so they describe that shot.
   */
  marks?: (seconds: number) => readonly IAutoMovieMark[];

  /**
   * Optional baked path walks, so an inspection trail of a walking node shows
   * its authored route, requested and effective pace and path baseline beside
   * the placed motion. Supply each
   * `AutoMovieEngineMotionTrajectory.followPathMotion` result the film plays
   * with the node it moves and the clock it starts on.
   */
  pathWalks?: readonly IAutoMovieRenderFilmProduction.IPathWalk[];

  /** Places every displayed object and the camera for an exact film second. */
  seek(seconds: number): void;

  /**
   * Places every displayed object and the camera as one shot of
   * `playback.sequence` shows them at its own shot-local `seconds`, during the
   * film second `filmSeconds`: a transition's outgoing shot, which `seek`
   * cannot place because the incoming entry is live there, or a shutter sample
   * or an inspection trail time of a shot outside its span. Read the dialogue
   * mouths at `filmSeconds`; every other member then describes this shot at
   * `seconds`. The hosts place a transition's two shots in either order and the
   * shot the picture shows most of last, so a fade's or a dissolve's first half
   * reads its records on this placement, then dissolve the pictures or dip them
   * through black, as the entry's transition says. `seconds` can fall outside
   * the trim, before its start by up to one shutter interval or a trail's
   * reach, or after its end by up to a trail's reach, into the shot's handles;
   * beyond the shot's own ends the shot holds its end states as its clips
   * clamp. Required when the sequence has a transition: a picture inside one is
   * refused without it, and so is a fitted view whose framing seconds include a
   * second inside one. Without it, a sample or trail time outside a shot's span
   * is placed by `seek` at the shot's nearest live second, so a cut's first
   * frame still shows nothing of the previous shot, with a shorter blur trail.
   */
  seekShot?(shot: string, seconds: number, filmSeconds: number): void;

  /** Releases the scene's resources when the Viewer page closes. */
  dispose(): void;
}

export namespace IAutoMovieRenderFilmProduction {
  /** Support records and the duration in seconds each measurement governs. */
  export interface ISupportHistory {
    /** The support wrenches in the film's world and clock. */
    readonly wrenches: readonly IAutoMoviePhysicalSupportWrench[];

    /** The duration covered by each cache step, in seconds. */
    readonly interval: number;
  }

  /** The whole-performance findings and coverage shared by inspection samples. */
  export type IVerdicts = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;

  /** The camera requirements of one placed sample. */
  export interface IInspectionCamera {
    /** Subjects the delivery camera must show at the sample's time. */
    readonly targets: AutoMovieRenderInspectionCamera.IObservePlacedProps["targets"];

    /**
     * Authored limit on near surfaces that belong to no required subject: a
     * `distance` in metres and a `maxCoverage` fraction of the frame. Absent,
     * the frame is checked at 1 m and half the frame as a warning.
     */
    readonly nearSurface?: AutoMovieRenderInspectionCamera.INearSurfaceLimit;
  }

  /** One baked path walk whose route and baseline inspection trails read. */
  export interface IPathWalk {
    /** Stable route identity within its played occurrence. */
    readonly id: string;

    /** Inspection path of the node the locomotion moves, such as an actor root. */
    readonly path: string;

    /** Shot id whose local clock the clip runs on; absent for the film clock. */
    readonly shot?: string;

    /** Second on that clock at which the clip's time zero plays. */
    readonly startSeconds: number;

    /** Pace requested from `followPathMotion`, metres per second. */
    readonly requestedSpeed: number;

    /** The baked walk `followPathMotion` returned. */
    readonly locomotion: IAutoMoviePathLocomotion;
  }
}
