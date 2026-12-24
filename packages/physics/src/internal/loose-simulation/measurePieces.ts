/** Read how long each piece is, metres. */
export function measurePieces(
  pieces: ArrayLike<number>,
  places: Float64Array,
): Float64Array {
  return Float64Array.from({ length: pieces.length / 2 }, (_, piece) => {
    const [a, b]: [number, number] = [
      3 * pieces[2 * piece],
      3 * pieces[2 * piece + 1],
    ];
    return Math.sqrt(
      (places[b] - places[a]) ** 2 + (places[b + 1] - places[a + 1]) ** 2 + (places[b + 2] - places[a + 2]) ** 2,
    );
  });
}
