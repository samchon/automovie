/**
 * Number for each corner the first one that stands at its place, itself where it is the first.
 *
 * Places are compared to the last bit, and 0 and -0 are one. The corners go into an open table by
 * the bits of their coordinates, so no text is written for any of them.
 *
 * @param positions Three finite numbers for each corner.
 */
export function firstCorners(positions: Float64Array): Int32Array {
  const count: number = positions.length / 3;
  // Adding 0 makes one place of 0 and -0.
  const places = new Float64Array(positions.length);
  for (let i = 0; i < places.length; ++i) places[i] = positions[i]! + 0;
  const words: Uint32Array = new Uint32Array(places.buffer);
  let size: number = 1;
  while (size < 2 * count) size *= 2;
  /** One more than the first corner of a place, 0 where the table is empty. */
  const table: Int32Array = new Int32Array(size);
  const firsts: Int32Array = new Int32Array(count);
  for (let corner: number = 0; corner < count; ++corner) {
    let hash: number = 0;
    for (let word: number = 6 * corner; word < 6 * corner + 6; ++word) {
      hash = Math.imul(hash ^ words[word]!, 0x9e3779b1);
      hash ^= hash >>> 15;
    }
    let slot: number = hash & (size - 1);
    for (; table[slot] !== 0; slot = (slot + 1) & (size - 1)) {
      const first: number = table[slot]! - 1;
      if (
        places[3 * first] === places[3 * corner] &&
        places[3 * first + 1] === places[3 * corner + 1] &&
        places[3 * first + 2] === places[3 * corner + 2]
      )
        break;
    }
    if (table[slot] === 0) table[slot] = corner + 1;
    firsts[corner] = table[slot]! - 1;
  }
  return firsts;
}
