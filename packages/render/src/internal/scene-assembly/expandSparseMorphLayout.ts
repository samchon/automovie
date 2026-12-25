import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import type { ISparseMorphTable } from "./ISparseMorphTable";
import { allocateSparseMorphTable } from "./allocateSparseMorphTable";
import { createSparseMorphLayout } from "./createSparseMorphLayout";

/**
 * Rebuild an owned CSR sparse GPU morph layout for a geometry expanded by
 * `toNonIndexed()` (when `indices !== null`) or shallow-cloned from a
 * non-indexed geometry (`indices === null`), such as `applyWearShading`
 * (#5149).
 *
 * Each corner vertex `c` inherits the exact ascending-target position and
 * optional normal CSR entries of its source vertex `v = indices ? indices[c] : c`
 * in freshly owned GPU textures, so disposing the intermediate indexed
 * geometry never releases textures still bound to the worn geometry.
 */
export function expandSparseMorphLayout(
  source: ISparseMorphLayout,
  indices: ArrayLike<number> | null,
): ISparseMorphLayout {
  const vertexCount: number = indices?.length ?? source.vertexCount;
  const positions: ISparseMorphTable<Float32Array> = expandTable(
    source.posOffsets,
    source.posEntries,
    indices,
    vertexCount,
    (length): Float32Array => new Float32Array(length),
  );
  const normals: ISparseMorphTable<Uint16Array> | null =
    source.normOffsets === null || source.normEntries === null
      ? null
      : expandTable(
          source.normOffsets,
          source.normEntries,
          indices,
          vertexCount,
          (length): Uint16Array => new Uint16Array(length),
        );
  return createSparseMorphLayout(
    [...source.names],
    vertexCount,
    positions,
    normals?.entryCount === 0 ? null : normals,
  );
}

/** Copy to each vertex the entries of the vertex that it comes from. */
function expandTable<Entries extends Float32Array | Uint16Array>(
  offsets: Uint32Array,
  entries: Entries,
  indices: ArrayLike<number> | null,
  vertexCount: number,
  allocate: (length: number) => Entries,
): ISparseMorphTable<Entries> {
  const counts: Uint32Array = new Uint32Array(vertexCount);
  for (let c: number = 0; c < vertexCount; ++c) {
    const v: number = indices === null ? c : indices[c]!;
    counts[c] = offsets[v + 1]! - offsets[v]!;
  }
  const table: ISparseMorphTable<Entries> = allocateSparseMorphTable(
    counts,
    allocate,
  );
  for (let c: number = 0; c < vertexCount; ++c) {
    const v: number = indices === null ? c : indices[c]!;
    if (counts[c] !== 0)
      table.entries.set(
        entries.subarray(4 * offsets[v]!, 4 * offsets[v + 1]!),
        4 * table.offsets[c]!,
      );
  }
  return table;
}
