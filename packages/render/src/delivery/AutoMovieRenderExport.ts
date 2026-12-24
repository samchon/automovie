import type {
  AutoMovieHumanoidBone,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
  IAutoMovieJointAxes,
  IAutoMovieModel,
  IAutoMovieMotion,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieResolveOutput,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieShotDisplay,
} from "@automovie/interface";

import { prepareExportClip } from "../internal/export-production/prepareExportClip";
import { prepareExportMotion } from "../internal/export-production/prepareExportMotion";
import { prepareExportOptics } from "../internal/export-production/prepareExportOptics";
import { prepareExportProduction } from "../internal/export-production/prepareExportProduction";
import { prepareExportStaged } from "../internal/export-production/prepareExportStaged";
import type { IAutoMovieRenderBody } from "../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyMotion } from "../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../scene/mesh/IAutoMovieRenderModelObject";

/** Bind a film's prepared editorial timeline to its immutable delivery evaluator. */
export namespace AutoMovieRenderExport {
  /**
   * Bind final world poses to a fixed export hierarchy. Each seek evaluates
   * the selected world frame once. An unrepresentable local transform or
   * unresolved driver stops delivery at the affected sample.
   */
  export function prepareClip(
    props: IClip,
  ): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
    return prepareExportClip(props);
  }

  /** A composed pose on one local output clock, optionally with other local tracks. */
  export interface IClip {
    /** Unique clip or occurrence identity in the pinned generation. */
    readonly id: string;

    /**
     * Output duration in seconds, including the endpoint.
     *
     * @minimum 0
     */
    readonly duration: number;

    /** Map local output seconds to the source clock before reading the world frame. */
    readonly clock?: Pick<IEntry, "sourceStartSeconds" | "rate">;

    /** Keep the same exported parent through attachments and releases. */
    readonly channels: readonly IResolvedChannel[];

    /**
     * Final composition, including constraints and handoffs, by source
     * second and requested side. A continuous Core frame resolver accepts
     * the second alone. Supply true limits for discontinuous channels.
     */
    readonly read: (
      seconds: number, side: "at" | "before" | "after",
    ) => Pick<IAutoMovieResolveOutput, "world" | "weights" | "deferredDrivers">;

    /** Independent local clips already retimed to the same output duration, in delivery order. */
    readonly additional?: readonly IAutoMovieExportSource.IClip[];
  }

  /** One property of a final world frame expressed in the recipient hierarchy. */
  export interface IResolvedChannel extends Pick<
    IAutoMovieExportSource.IChannel,
    "source" | "times"
  > {
    /** Key in the resolver's world or target-order weights map. */
    readonly node: string;

    /** Resolver key of the exported parent, or null for world space and weights. */
    readonly parent: string | null;

    /** Local property to write. Weights follow the exported mesh target order. */
    readonly path: "translation" | "rotation" | "scale" | "weights";

    /**
     * Final local law after composition. Default to sampled when the law
     * is unknown. Supply all mandatory instants in the chosen time domain.
     */
    readonly interpolation?: "sampled" | "LINEAR" | "STEP";

    /**
     * The times default to output seconds. Choose source for authored
     * cuts inside this occurrence. Each bound cut then reads its exact
     * source second on both sides, even after non-integral retiming.
     */
    readonly timeDomain?: "source" | "output";
  }

  /**
   * Bind one admitted native motion to an exclusive Render model. Sample
   * the player's final joint transforms and mesh weights in clip seconds.
   * Root travel uses translation and rotation. The player ignores pose root
   * scale. The caller owns the model and reserves it until the lease expires.
   */
  export function prepareMotion(
    props: IMotion,
  ): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
    return prepareExportMotion(props);
  }

  /** A native clip and a dedicated model object built from the same generation. */
  export interface IMotion {
    /** Delivery address of the model or its staged placement. */
    readonly source: readonly ["model", string] | readonly ["scene", string, "placement", string];
    /** Generated model supplying the rigid hierarchy and target order. */
    readonly model: IAutoMovieModel;
    /** Detached, exclusively owned playback instance. */
    readonly target: IAutoMovieRenderModelObject;
    /** One motion cycle on its original clock. */
    readonly motion: IAutoMovieMotion;
    /** Clinical joint axes used by the original player. */
    readonly jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
    /** Apply joint limits in the same order as playback. Defaults to false. */
    readonly clampToRom?: boolean;
    /** Clinical neutral frames of the playback instance. */
    readonly restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
    /** Additional mandatory contact, handoff or extremum seconds on this cycle. */
    readonly times?: readonly number[];
  }

  /**
   * Bind one body of a compiled staging to an exclusive Render model, whatever its rig
   * is. Every sample writes the model as the renderer does and reads its local
   * transforms and weights. Times count from the begin of the interval.
   *
   * The correctives of a skin and the points of loose parts change the form of a
   * surface, which no channel of a clip carries. The file has the plain skin, and the
   * clip names the loose parts. A part or bone that the drawn model lacks and a second
   * outside the interval are left out of the clip and named beside it.
   */
  export function prepareStaged(
    props: IStaged,
  ): IAutoMovieResult<IStagedClip, IAutoMovieExportError, IStagedClip | null> {
    return prepareExportStaged(props);
  }

  /** A body of a compiled staging and a dedicated model object that draws it. */
  export interface IStaged extends Pick<
    IMotion,
    "source" | "model" | "target"
  > {
    /** Unique clip identity in the pinned generation. */
    readonly id: string;
    /** Rig and joints of the body, from the same declaration as the model. */
    readonly body: IAutoMovieRenderBody;
    /** The compiled motion, the number of the body in it and the seconds to export. */
    readonly motion: IAutoMovieRenderBodyMotion;
    /** Additional mandatory seconds, on the clock of the motion. */
    readonly times?: readonly number[];
  }

  /** The clip of a staged body and what of its movement it does not carry. */
  export interface IStagedClip
    extends
      IAutoMovieExportSource.IClip,
      Pick<IAutoMovieRenderBodyBinding, "bare" | "silent"> {
    /** Loose parts, by id. They stay in the file as the model has them. */
    readonly loose: readonly string[];
  }

  /**
   * Capture a film's clock once, without acquiring any models or resources.
   * Entries may overlap or leave gaps, on whole output frames. The generation of
   * a requested range has a segment for every occurrence shown in it, so the
   * segments of a range inside a transition overlap and those of a range with a
   * gap leave it open. Refuse subframe spans. Acquire each requested generation
   * separately, advancing inherited state from the film opening before trimming.
   * An evaluator exception releases the lease and propagates to the caller.
   */
  export function prepareProduction<State>(
    props: IProduction<State>,
  ): IAutoMovieResult<IAutoMovieExportSource, IAutoMovieExportError, null> {
    return prepareExportProduction(props);
  }

  /** One revision of the playback timeline and its matching evaluator. */
  export interface IProduction<State> {
    /**
     * Production identifier.
     *
     * @minLength 1
     */
    readonly id: string;

    /**
     * Generation covering editorial placement as well as assets and bindings.
     *
     * @minLength 1
     */
    readonly revision: string;

    /** Exact output frames per second. */
    readonly frameRate: IAutoMovieProductionFrameRate;

    /** The same prepared timeline used to place the film in the viewer. */
    readonly timeline: IAutoMoviePlaybackTimeline;

    /** Pin all required data within the capture budget, or return null. */
    acquire(request: IAutoMovieExportProduction): IPin<State> | null;
  }

  /** Immutable generation with explicit continuity from entry to entry. */
  export interface IPin<State> extends Omit<IAutoMovieExportSource.IGeneration,
    "production" | "scenes" | "clips" | "outcomes"> {
    /** Initial prop, light and other inherited state before the first entry. */
    readonly opening: State;

    /** Resolve the next opening without constructing an unrequested stage. */
    advance(entry: IEntry, opening: State): State;

    /** Bind a selected occurrence at its original opening, before range cropping. */
    stage(entry: IEntry, opening: State): IStage;
  }

  /** Full occurrence including its original affine source clock. */
  export interface IEntry extends Required<Pick<IAutoMovieExportSource.IShot,
    "origin" | "shot" | "outputStartSeconds" | "sourceStartSeconds" | "rate">> {
    /**
     * Sequence index, distinguishing repeated uses of a shot.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly entry: number;

    /**
     * First excluded output frame of the original occurrence.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly end: number;
  }

  /** Immutable evaluated occurrence. Share an ID only by sharing the same record. */
  export interface IStage extends Pick<IAutoMovieExportSource.IShot,
    "camera" | "aspectRatio" | "crop" | "topology"> {
    /** Stage with inherited opening state already applied. */
    readonly scene: IAutoMovieSceneDisplay;

    /**
     * Local output seconds since origin, with sourceStartSeconds + rate * time
     * already applied by the evaluator. Null guarantees a constant pose.
     */
    readonly clip: IAutoMovieExportSource.IClip | null;

    /**
     * Omitted native tracks of any kind the shot has. The adapter reports the
     * ones active in the selected range without publishing cue content or
     * loading resources. A motion that `clip` carries is not omitted.
     */
    readonly omitted?: Partial<Omit<IAutoMovieShotDisplay,
      "id" | "name" | "scene" | "duration" | "camera" | "fonts" | "interactions">>;

    /** Report other unrepresented tracks. The adapter adds the shot scope. */
    readonly outcomes: readonly IAutoMovieExportOutcome[];
  }

  /**
   * Bind admitted camera and light tracks on one occurrence. A looping clip is
   * written out to the end of the occurrence, and a value that jumps where its
   * cycle starts anew does so within one binary32 step of time.
   * Attach the clip to the staged scene or include it in prepareClip's
   * additional list. Static properties stay on the inherited opening scene.
   * Supply already composed channels for layered motion.
   */
  export function prepareOptics(
    props: IOptics,
  ): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
    return prepareExportOptics(props);
  }

  /** Camera and lights on a single pinned occurrence's affine playback clock. */
  export interface IOptics extends Pick<IClip, "id" | "duration" | "clock"> {
    /** Resolved opening stage, including inherited photometric settings. */
    readonly scene: Pick<IAutoMovieSceneDisplay, "id" | "cameras" | "lights">;
    /** Native tracks from the same admitted shot. */
    readonly shot: Pick<IAutoMovieShotDisplay, "camera" | "cameraMotion" | "lightMotions">;
  }
}
