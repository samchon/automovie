import type { IFrameShares } from "./IFrameShares";

/** Hands a push at a frame on to the links of one body that carry this frame. */
export interface IFrameLoad {
  /** Numbers of these links, each once. Empty when no link of the body carries it. */
  readonly links: readonly number[];

  /** Each way by which one of them carries the frame, with the greatest share of it. */
  readonly ways: readonly IFrameLoad.IWay[];

  /**
   * Add a force at a place that goes with the frame, and a moment, to these links.
   *
   * @param shares What the reading of the frame gave at that second.
   * @param links Frames of the links of each body of the request.
   * @param place Metres in the world.
   * @param out Six numbers in world axes for each link of the body, the moment about the origin of the link.
   */
  readonly add: (
    shares: IFrameShares | null,
    links: readonly Float64Array[],
    place: ArrayLike<number>,
    force: ArrayLike<number>,
    moment: ArrayLike<number>,
    out: Float64Array,
  ) => void;
}
export namespace IFrameLoad {
  /** A link that carries a frame. */
  export interface IWay {
    /** Number of the link. */
    readonly link: number;

    /** Greatest share of a push that it gets. No share changes over time but where a frame is laid on solids. */
    readonly share: number;

    /** Metres from the origin of the link to the frame, or `null` where the frame is not fixed in it. */
    readonly arm: number | null;
  }
}
