import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieMotionHumanCueTrack,
} from "@automovie/interface";

/** Declare score tracks for a performance. The compiler places all film instants. */
export namespace AutoMovieMotionHumanCue {
  /** A crowd responds by section, at named seconds or along the path of a wave. */
  export function sectionWave(
    wave: IAutoMovieMotionHumanCue.ISectionWave,
  ): IAutoMovieMotionHumanCueTrack.ISectionWave {
    return { type: "sectionWave", wave };
  }

  /** Mark each preparatory word and its command of execution. */
  export function orders(
    orders: readonly IAutoMovieMotionHumanCue.IOrder[],
  ): IAutoMovieMotionHumanCueTrack.IOrders {
    return { type: "orders", orders };
  }

  /** Select published labels from an authored list of instants. */
  export function instants(
    source: IAutoMovieMotionHumanCue.IInstants,
    names?: readonly string[],
  ): IAutoMovieMotionHumanCueTrack.IInstants {
    return {
      type: "instants",
      source,
      ...(names === undefined ? {} : { names }),
    };
  }

  /** Mark every beat and the first beat of each bar. */
  export function beats(
    beats: IAutoMovieMotionHumanCue.IBeats,
  ): IAutoMovieMotionHumanCueTrack.IBeats {
    return { type: "beats", beats };
  }

  /** Publish line boundaries, phrase accents and named speech marks. */
  export function dialogue(
    lines: readonly IAutoMovieMotionHumanCue.ILine[],
  ): IAutoMovieMotionHumanCueTrack.IDialogue {
    return { type: "dialogue", lines };
  }
}
