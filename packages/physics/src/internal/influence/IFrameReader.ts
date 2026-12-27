import type { IFrameShares } from "./IFrameShares";

/**
 * Writes a stated frame in motion at a second.
 *
 * `links` holds the frames of the links of each body of the request, in its order.
 *
 * @returns The shares by which others carry it there, or `null` when it is not made of others.
 */
export type IFrameReader = (
  second: number,
  links: readonly Float64Array[],
  out: Float64Array,
) => IFrameShares | null;
