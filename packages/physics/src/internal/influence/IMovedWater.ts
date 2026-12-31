import type { IMovedFrame } from "./IMovedFrame";
import type { IWaveChange } from "./IWaveChange";

/** The frame that carries a fluid, with the waves that run over it. */
export interface IMovedWater extends IMovedFrame {
  /** The waves, or `null` for a plain surface. */
  readonly waves: IMovedWater.IWaves | null;

  /** Height of the bed in the world, metres, or `null` where it has none. */
  readonly bed: number | null;

  /** Where it ends sideways, or `null` where it goes on for ever. */
  readonly shore: IMovedWater.IShore | null;
}
export namespace IMovedWater {
  /** The outline of a finite water, which stands still in the axes of the frame that carries it. */
  export interface IShore {
    /** Whether a place in the world at the begin is within it. */
    readonly holds: (place: readonly [number, number, number]) => boolean;

    /** Metres from such a place to the nearest side of it, along the level axes of that frame. */
    readonly away: (place: readonly [number, number, number]) => number;
  }

  /** Waves in the axes of the frame that carries them. No state of a body changes them there. */
  export interface IWaves extends Pick<IWaveChange, "fastest" | "read"> {
    /** Greatest absolute second of the interval. */
    readonly time: number;

    /** Reads the plane of the surface near a place in the world at the begin: a frame with its origin on the surface. */
    readonly plane: (place: readonly number[]) => Float64Array;
  }
}
