import type { ILooseMover } from "./ILooseMover";

/** How loose parts follow what carries them, each point later the farther it is from there. */
export interface ILooseLag {
  /** The original movers followed by any free roots that only the lag reads. */
  readonly movers: readonly ILooseMover[];

  /** The links that hold a point of some part. */
  readonly links: readonly ILooseLag.ILink[];

  /** The points that no link holds, each behind the one that it hangs on. */
  readonly points: readonly ILooseLag.IPoint[];
}
export namespace ILooseLag {
  /** A link that holds points. */
  export interface ILink {
    /** Number of its mover. */
    readonly mover: number;

    /** The root of the rig at rest, in which the rest shape is stated, as that mover carries it. */
    readonly root: Float64Array;
  }

  /** A point that follows. */
  export interface IPoint {
    /** Its number. */
    readonly point: number;

    /** The next point on the way to what holds it. It keeps its distance from that one. */
    readonly parent: number;

    /** The links that carry it, by shares that add up to 1. */
    readonly carriers: readonly ICarrier[];

    /** Metres along the matter to the nearest held point. */
    readonly way: number;

    /** The square of the rate at which its stiffness alone brings it back into its shape, per second squared. */
    readonly firm: number;

    /** Radians per second at which it comes back by the lag that its part states, or `null` where its weight and its stiffness tell it. */
    readonly rate: number | null;

    /** Cubic metres that a kilogram around it takes up. 0 where no fluid reaches it. */
    readonly takes: number;

    /** Newtons on that kilogram for a fluid of 1 kilogram per cubic metre that goes by at 1 metre per second. */
    readonly faces: number;
  }

  /** A link with the held point of it that is nearest along the matter. */
  export interface ICarrier {
    /** Number of the link in the list. */
    readonly link: number;

    /** The held point. */
    readonly seat: number;

    /** Its share. */
    readonly share: number;
  }
}
