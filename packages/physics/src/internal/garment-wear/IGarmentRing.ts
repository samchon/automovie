import type { IAutoMovieVector3 } from "@automovie/interface";

/** A part of a wearer that cloth goes round, ready to be asked. */
export interface IGarmentRing {
  /** The curve around the part. */
  readonly points: readonly IAutoMovieVector3[];

  /** The middle of the part. */
  readonly line: readonly IAutoMovieVector3[];

  /** Mean distance of the curve from the middle, metres. */
  readonly radius: number;

  /**
   * The place of the line that lies nearest to a point.
   *
   * @param beyond Whether the line goes straight on past both its ends.
   */
  readonly nearest: (
    point: IAutoMovieVector3,
    beyond: boolean,
  ) => IGarmentRing.INearest;

  /** The section square to the line at a level, which may lie past its ends. */
  readonly frame: (level: number) => IGarmentRing.IFrame;
}
export namespace IGarmentRing {
  export interface INearest {
    readonly distance: number;

    /** Metres along the line from its place nearest to the curve. */
    readonly level: number;

    /** Metres along the line to its nearer end, zero past it. */
    readonly inside: number;
  }

  export interface IFrame {
    readonly origin: IAutoMovieVector3;
    readonly along: IAutoMovieVector3;

    /** Unit directions in the section, which turn from `side` over `front` about `along`. */
    readonly side: IAutoMovieVector3;
    readonly front: IAutoMovieVector3;
  }
}
