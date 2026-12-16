import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieScene,
} from "@automovie/interface";

import { prepareExportProduction } from "../internal/export-production/prepareExportProduction";

/** Bind a film's prepared editorial timeline to its immutable delivery evaluator. */
export namespace AutoMovieRenderExport {
  /**
   * Capture a hard-cut clock once, without acquiring any models or resources.
   * Refuse gaps, overlaps and subframe spans. Acquire each requested generation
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

  /** Immutable generation with explicit continuity across hard cuts. */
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
    "camera" | "aspectRatio" | "topology"> {
    /** Stage with inherited opening state already applied. */
    readonly scene: IAutoMovieScene;

    /**
     * Local output seconds since origin, with sourceStartSeconds + rate * time
     * already applied by the evaluator. Null guarantees a constant pose.
     */
    readonly clip: IAutoMovieExportSource.IClip | null;

    /** Report every unrepresented track. The adapter adds the shot scope. */
    readonly outcomes: readonly IAutoMovieExportOutcome[];
  }
}
