import type { INumberRates } from "./INumberRates";
import type { IPlaceRates } from "./IPlaceRates";
import type { IRates } from "./IRates";

/** A fluid with its surface over a time. */
export interface IWaterRates {
  /** The frame that carries it, at the begin and at the end. */
  readonly carriers: readonly [from: Float64Array, to: Float64Array];

  /** The attitude of that frame. */
  readonly turn: IRates;

  /** Its turning speed, radians per second. */
  readonly spin: IRates;

  /** Bound the fluid as places meet it that move through it. */
  readonly meet: (places: readonly IPlaceRates[]) => readonly IWaterRates.IMeeting[];
}
export namespace IWaterRates {
  /** The fluid at a place that moves through it. */
  export interface IMeeting {
    /** The plane of the surface near the place, at the begin and at the end: a frame with its origin on the surface. */
    readonly planes: readonly [from: Float64Array, to: Float64Array];

    /** The place in the axes of the frame that carries the fluid. */
    readonly local: IRates;

    /** Its height above the origin of that frame, along Y of it. */
    readonly up: INumberRates;

    /** Its height above the plane, metres. */
    readonly height: INumberRates;

    /** The normal of the plane in world axes. */
    readonly normal: IRates;

    /** The speed of the plane at the place, in world axes. */
    readonly speed: IRates;
  }
}
