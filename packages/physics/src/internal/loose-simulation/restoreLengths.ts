/**
 * Take back what the pieces of a cord were made longer for one frame.
 *
 * @param lengths Metres of each piece after it.
 * @param own Metres of each before it.
 * @param wide Metres with which it was made.
 */
export function restoreLengths(
  lengths: Float64Array,
  own: Float64Array,
  wide: Float64Array,
): Float64Array {
  return own === wide
    ? lengths
    : lengths.map((value, piece) => (own[piece] === wide[piece]
        ? value
        : (value * own[piece]) / wide[piece]));
}
