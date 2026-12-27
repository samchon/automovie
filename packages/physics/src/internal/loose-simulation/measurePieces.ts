import { squared } from "./squared";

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
      squared(places[b] - places[a]) + squared(places[b + 1] - places[a + 1]) + squared(places[b + 2] - places[a + 2]),
    );
  });
}
