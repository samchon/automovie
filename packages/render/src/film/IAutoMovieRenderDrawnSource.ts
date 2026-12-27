import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * Something that a film draws beside what `seek` places, such as a cloth, a
 * liquid or a crowd.
 *
 * A film lists its sources in `drawn`. The host mounts each once, updates all of
 * them in that order after each placement, and releases them in reverse. A
 * source that cannot be mounted is left out and named, and the rest is drawn.
 */
export interface IAutoMovieRenderDrawnSource {
  /** Unique among the sources of the film. Of two alike the first is drawn. */
  readonly id: string;

  /** Put the objects of the source into the scene of one mount of the film. */
  readonly mount: (
    stage: IAutoMovieRenderDrawnSource.IStage,
  ) => IAutoMovieRenderDrawnSource.IMounted;
}
export namespace IAutoMovieRenderDrawnSource {
  /** What a source is mounted into. */
  export interface IStage {
    /** The scene of the film, which the source adds its objects to. */
    readonly scene: THREE.Scene;

    /** The camera of the film, which stands at each update as it was placed. */
    readonly camera: THREE.Camera;

    /** Height of the delivered picture in pixels. */
    readonly height: number;

    /** The edit of the film. Absent for a film without `playback`. */
    readonly production?: IAutoMovieProductionReader;

    /** The selected play's span on the mounted edit, or null in a gap. */
    readonly playAt?: (
      seconds: number,
      shot?: IShot,
    ) => IAutoMovieSequenceDisplay.ISpan | null;
  }

  /** A source in the scene of one mount. */
  export interface IMounted {
    /**
     * Show the source at a placement. Equal placements show equal pictures, in
     * any order of the calls.
     */
    update(placed: IAutoMovieRenderDrawnSource.IPlacement): void;

    /** Take the objects out of the scene and release them. */
    dispose(): void;
  }

  /** Where the film was just placed. */
  export interface IPlacement {
    /** Second of the film, within its length. */
    readonly seconds: number;

    /**
     * The shot that was placed at a second of its own clock, as a transition
     * places its outgoing one. Absent: the film was placed at `seconds`.
     */
    readonly shot?: IAutoMovieRenderDrawnSource.IShot;
  }

  /** A shot at a second of its own clock. */
  export interface IShot {
    readonly shot: string;
    readonly time: number;
    /** The selected occurrence when the same shot plays more than once. */
    readonly entryId?: string;
  }
}
