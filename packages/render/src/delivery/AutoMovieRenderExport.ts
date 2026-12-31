import { AutoMovieExport } from "@automovie/exchange";
import type {
  AutoMovieCompilerSide,
  IAutoMovieClip,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportReport,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieMotionInterval,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieShot,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import { prepareExportClip } from "../internal/export-production/prepareExportClip";
import { prepareExportOptics } from "../internal/export-production/prepareExportOptics";
import { prepareExportPerformance } from "../internal/export-production/prepareExportPerformance";
import { prepareExportProduction } from "../internal/export-production/prepareExportProduction";
import { prepareExportStaged } from "../internal/export-production/prepareExportStaged";
import type { IAutoMovieRenderBody } from "../scene/mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderBodyMotion } from "../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../scene/mesh/IAutoMovieRenderModelObject";

/** Deliver what a staged motion or a film plays, as the renderer draws it. */
export namespace AutoMovieRenderExport {
  /**
   * Write a staged performance with all of its subjects into one file.
   *
   * People, animals, vehicles, machines and what they hold are all bodies of the motion and are
   * written alike, each as a placement of one scene that one clip moves. The `warnings` name
   * what the file cannot hold, such as a loose part or a lamp that is switched on, and every
   * subject that could not be written. It fails only where no file can come of the request.
   */
  export function writePerformance(
    { names, resolve, signal, ...props }: IWritePerformance,
  ): Promise<IAutoMovieResult<IAutoMovieExportDelivery, IAutoMovieExportError, IAutoMovieExportReport>> {
    return AutoMovieExport.write({
      ...prepareExportPerformance(props),
      names,
      resolve,
      signal,
    });
  }

  /** A staged performance and what its file waits for. */
  export interface IWritePerformance
    extends
      IPerformance,
      Pick<AutoMovieExport.IWriteProps, "names" | "resolve" | "signal"> {}

  /**
   * State the request and the source of a staged performance without writing it.
   *
   * Export both from a module for the command `export`, or pass them to `AutoMovieExport.admit`
   * to look at the plan first. The models are drawn when the source is acquired.
   */
  export function performance(props: IPerformance): AutoMovieExport.IProps {
    return prepareExportPerformance(props);
  }

  /** A staged motion, the models that show its bodies and the program that will read them. */
  export interface IPerformance extends Pick<
    AutoMovieExport.IModelProps,
    "format" | "recipient"
  > {
    /**
     * Name of the performance. The scene and the clip of the file have it.
     *
     * @minLength 1
     */
    readonly id: string;

    /** The compiled motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** Read every body at a second of the interval, as the player of the motion gives them. */
    readonly read: (
      second: number,
      side: AutoMovieCompilerSide,
    ) => Pick<IAutoMovieStagedSample, "bodies">;

    /**
     * The seconds to write, both ends included. The clip counts from the first of them. Absent,
     * the whole motion.
     */
    readonly interval?: IAutoMovieMotionInterval;

    /** What is written. A body that no subject shows is left out. */
    readonly subjects: readonly ISubject[];

    /** Seconds of the motion that have to be keys beside those in which its law can change. */
    readonly times?: readonly number[];

    /** Placements that no body moves, cameras, lights and the rest of the scene around the subjects. */
    readonly scene?: Partial<Omit<IAutoMovieSceneDisplay, "id">>;

    /** The models of the placements in `scene`, each once. */
    readonly models?: readonly IAutoMovieModel[];

    /**
     * Clips that play beside the bodies, such as the one of {@link prepareOptics}. Each is as
     * long as the interval and counts from its first second.
     */
    readonly additional?: readonly IAutoMovieExportSource.IClip[];

    /** Fields of the request that differ from what follows from the subjects. */
    readonly request?: Partial<Omit<IAutoMovieExportScene, "type" | "scene">>;

    /** What the models themselves do not hold, such as external pictures. */
    readonly generation?: Partial<Omit<IAutoMovieExportSource.IGeneration, "revision" | "models" | "scenes" | "clips">>;
  }

  /** A body of the motion and the model that shows it. */
  export interface ISubject extends Pick<IAutoMovieRenderBody, "joints" | "webs"> {
    /** Id of the body in the motion. */
    readonly body: string;

    /** Name of its placement in the file. Absent, that of the body. */
    readonly id?: string;

    /** The model. Several subjects can share one. */
    readonly model: IAutoMovieModel;

    /** A drawn copy of the model at rest that nothing else moves. Absent, one is made. */
    readonly target?: IAutoMovieRenderModelObject;
  }

  /**
   * Bind final world poses to a fixed export hierarchy. Each seek evaluates
   * the selected world frame once. An unrepresentable local transform stops
   * delivery at the affected sample.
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
    ) => IFrame;

    /** Independent local clips already retimed to the same output duration, in delivery order. */
    readonly additional?: readonly IAutoMovieExportSource.IClip[];
  }

  /** The final frame of a composition at one second. */
  export interface IFrame {
    /** World matrix of each node, 16 numbers by columns. */
    readonly world: Map<string, number[]>;

    /** Weights of the morph targets of each node that has any, in mesh target order. */
    readonly weights: Map<string, number[]>;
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
  export interface IStaged {
    /** Delivery address of the model or its staged placement. */
    readonly source: readonly ["model", string] | readonly ["scene", string, "placement", string];
    /** Generated model supplying the rigid hierarchy and target order. */
    readonly model: IAutoMovieModel;
    /** Detached, exclusively owned playback instance. */
    readonly target: IAutoMovieRenderModelObject;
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

    /** What the motion changes in the picture of the body and the clip cannot hold. */
    readonly outcomes: readonly IAutoMovieExportOutcome[];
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
     * Omitted tracks that the shot declares. The adapter reports the ones active
     * in the selected range without publishing cue content or loading resources.
     */
    readonly omitted?: Pick<IAutoMovieShot, "surfaceGraphics" | "practicalSurfaces" | "flames" | "adjustments">;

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
    /** The camera of the scene that the occurrence shows and what moves it and the lights. */
    readonly shot: {
      /** Id of the camera in `scene`. */
      readonly camera: string;

      /** What moves the camera. Null, it keeps its place and lens. */
      readonly cameraMotion: IAutoMovieClip | null;

      /** What moves the lights. Absent, they keep their settings. */
      readonly lightMotions?: readonly IAutoMovieClip[];
    };
  }
}
