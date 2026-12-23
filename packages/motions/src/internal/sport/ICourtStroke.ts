import type { IAutoMovieVector3 } from "@automovie/interface";

/** One planted skill of both hands on a court, with its hands in arm lengths. */
export interface ICourtStroke {
  /** Seconds of the preparation, the stroke, its follow-through, the hold and the way back. */
  readonly seconds: {
    readonly prepare: number; readonly attack: number; readonly follow: number; readonly hold: number; readonly relax: number;
  };

  /** How far the hips sink, a share of the stature. */
  readonly depth: number;

  /** Degrees the trunk leans forward. */
  readonly pitch: number;

  /** The palms as the stroke is ready, at the stroke and at its end, which is that of the stroke when absent. */
  readonly ready: IAutoMovieVector3;
  readonly stroke: IAutoMovieVector3;
  readonly strokeEnd?: IAutoMovieVector3;
}
