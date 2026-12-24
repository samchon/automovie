/**
 * Writes a stated frame in motion at a second.
 *
 * `links` holds the frames of the links of each body of the request, in its order.
 */
export type IFrameReader = (
  second: number,
  links: readonly Float64Array[],
  out: Float64Array,
) => void;
