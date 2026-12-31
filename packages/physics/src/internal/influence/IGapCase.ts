import type { IFrameGap } from "./IFrameGap";
import type { ILinkBounds } from "./ILinkBounds";

/**
 * A body over a time from its state at the begin, and how far another state of it is away at each second.
 *
 * What is read holds at the begin. The bounds say how far it goes from there, so both together hold at every second.
 */
export interface IGapCase {
  /** The first second. */
  readonly second: number;

  /** The second at which the time ends, which itself does not count. The first one again where that alone is asked. */
  readonly to: number;

  /** Seconds between both, rounded up. */
  readonly length: number;

  /** Frame of the root. */
  readonly root: Float64Array;

  /** Frames of the links of each body of the request. */
  readonly links: readonly Float64Array[];

  /** How far the root of the other state is away at any of these seconds. */
  readonly gap: IFrameGap;

  /** Gives how far a link of a body is away then. */
  readonly gaps: (body: number, link: number) => IFrameGap;

  /** Gives how far and how fast a link goes over the time from the state that is read. */
  readonly bounds: ILinkBounds;

  /** The same as the root sees it. */
  readonly rides: ILinkBounds;
}
