import { AutoMovieFilmMorphLayoutOperations } from "@automovie/film";

import type { ISparseMorphTable } from "./ISparseMorphTable";

/**
 * Lay out an empty table for a stated number of entries of each vertex, in
 * arrays that already have the size of their textures.
 *
 * @param counts Entries of each vertex.
 * @param allocate Makes the array of the entries, of a length in numbers.
 */
export function allocateSparseMorphTable<
  Entries extends Float32Array | Uint16Array,
>(
  counts: Uint32Array,
  allocate: (length: number) => Entries,
): ISparseMorphTable<Entries> {
  const [offsetWidth, offsetHeight, offsetLayers] =
    AutoMovieFilmMorphLayoutOperations.size(counts.length + 1);
  const offsets: Uint32Array = new Uint32Array(
    offsetWidth * offsetHeight * offsetLayers,
  );
  let entryCount: number = 0;
  for (let v: number = 0; v < counts.length; ++v) {
    offsets[v] = entryCount;
    entryCount += counts[v]!;
  }
  offsets[counts.length] = entryCount;
  const [width, height, layers] =
    AutoMovieFilmMorphLayoutOperations.size(entryCount);
  return {
    offsets,
    offsetSize: [offsetWidth, offsetHeight, offsetLayers],
    entries: allocate(4 * width * height * layers),
    entryCount,
    entrySize: [width, height, layers],
  };
}
