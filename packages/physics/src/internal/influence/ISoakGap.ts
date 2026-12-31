import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFrameBound } from "./IFrameBound";
import type { IFrameGap } from "./IFrameGap";
import type { IRange } from "./IRange";
import type { IWaveGap } from "./IWaveGap";

/**
 * How a solid lies in a fluid over a time, and how far that can differ between two near states at the same second.
 *
 * Where one second alone is asked, both ends of what the state that is read has are the same number.
 */
export interface ISoakGap {
  /** Between which shares of the solid lie in the fluid in the state that is read, whatever other fluids take of it. */
  readonly wet: IRange;

  /** Least share in either state. */
  readonly least: number;

  /** Greatest share in either state. */
  readonly greatest: number;

  /** How far the share differs, at most 1. */
  readonly change: number;

  /** The eight parts in the order of the law. */
  readonly parts: readonly ISoakGap.IPart[];
}
export namespace ISoakGap {
  /** One of the eight parts. */
  export interface IPart {
    /** Its middle in the axes of the link, metres. */
    readonly spot: IAutoMovieVector3;

    /** The same in the world at the begin, in the state that is read. */
    readonly place: readonly [number, number, number];

    /** How far a frame on the link in that middle differs. */
    readonly moved: IFrameGap;

    /** How that frame goes over the time. */
    readonly goes: IFrameBound;

    /** Greatest share of it that the fluid bears in the state that is read, within its bed and its shore. */
    readonly share: number;

    /** How far that share differs, at most 1. */
    readonly change: number;

    /** Half of its height along the normal of the surface there. */
    readonly span: ISpan;

    /** The surface near its middle. */
    readonly water: IWaveGap;
  }

  /** Half of the height of a part, metres. */
  export interface ISpan {
    /** In the state that is read. */
    readonly own: IRange;

    /** In either state. */
    readonly any: IRange;

    /** How far it differs. */
    readonly change: number;
  }
}
