import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import type { ISparseMorphTable } from "./ISparseMorphTable";
import { SPARSE_MORPH_NORMAL_INDEX } from "./SPARSE_MORPH_NORMAL_INDEX";
import { allocateSparseMorphTable } from "./allocateSparseMorphTable";
import { createSparseMorphLayout } from "./createSparseMorphLayout";

/**
 * Pack sparse or dense morph targets of one region geometry into per-vertex
 * CSR GPU textures (#5149).
 *
 * Nonzero position deltas are stored in full `RGBA32F` `(dx, dy, dz, targetIndex)`
 * in ascending target-index order per vertex so GPU evaluation matches Three's
 * additive Float32 accumulation order bit-for-bit without expanding zero entries
 * across untouched vertices. Nonzero normal deltas are packed independently into
 * `RGBA16F` `(dnx, dny, dnz, targetIndex)` only when present, so targets with
 * `normals === null` allocate zero normal texels. Targets past
 * `SPARSE_MORPH_NORMAL_INDEX.limit` move the surface without turning its normals.
 */
export function buildSparseMorphLayout(
  targets: readonly IAutoMovieMeshMorphTarget[],
  vertexCount: number,
): ISparseMorphLayout {
  const positions: ISparseMorphTable<Float32Array> = packChannel(
    targets.map(
      ({ indices, positions: deltas }, target): IChannelTarget => ({
        indices: indices ?? null,
        deltas,
        mark: target,
      }),
    ),
    vertexCount,
    (length): Float32Array => new Float32Array(length),
    (value): number => value,
  );
  const normals: ISparseMorphTable<Uint16Array> = packChannel(
    targets
      .slice(0, SPARSE_MORPH_NORMAL_INDEX.limit)
      .flatMap(({ indices, normals: deltas }, target): IChannelTarget[] =>
        deltas === null
          ? []
          : [
              {
                indices: indices ?? null,
                deltas,
                mark: SPARSE_MORPH_NORMAL_INDEX.write(target, targets.length),
              },
            ],
      ),
    vertexCount,
    (length): Uint16Array => new Uint16Array(length),
    (value): number => THREE.DataUtils.toHalfFloat(value),
  );
  return createSparseMorphLayout(
    targets.map(({ name }): string => name),
    vertexCount,
    positions,
    normals.entryCount === 0 ? null : normals,
  );
}

/** What one target adds to one channel. */
interface IChannelTarget {
  /** The vertices of the deltas, or null for every vertex in turn. */
  readonly indices: ArrayLike<number> | null;
  /** Three numbers for each vertex. */
  readonly deltas: ArrayLike<number>;
  /** The number by which an entry names the target. */
  readonly mark: number;
}

/** Count the deltas that are not zero, lay out their table and fill it target by target. */
function packChannel<Entries extends Float32Array | Uint16Array>(
  targets: readonly IChannelTarget[],
  vertexCount: number,
  allocate: (length: number) => Entries,
  store: (value: number) => number,
): ISparseMorphTable<Entries> {
  const counts: Uint32Array = new Uint32Array(vertexCount);
  for (const { indices, deltas } of targets) {
    const count: number = indices?.length ?? vertexCount;
    for (let k: number = 0; k < count; ++k) {
      if (!movesTriple(deltas, 3 * k)) continue;
      const v: number = indices === null ? k : indices[k]!;
      counts[v] = counts[v]! + 1;
    }
  }
  const table: ISparseMorphTable<Entries> = allocateSparseMorphTable(
    counts,
    allocate,
  );
  const { entries }: ISparseMorphTable<Entries> = table;
  const cursor: Uint32Array = table.offsets.slice(0, vertexCount);
  for (const { indices, deltas, mark } of targets) {
    const count: number = indices?.length ?? vertexCount;
    for (let k: number = 0; k < count; ++k) {
      const from: number = 3 * k;
      if (!movesTriple(deltas, from)) continue;
      const v: number = indices === null ? k : indices[k]!;
      const to: number = 4 * cursor[v]!;
      cursor[v] = cursor[v]! + 1;
      entries[to] = store(deltas[from]!);
      entries[to + 1] = store(deltas[from + 1]!);
      entries[to + 2] = store(deltas[from + 2]!);
      entries[to + 3] = mark;
    }
  }
  return table;
}

function movesTriple(deltas: ArrayLike<number>, at: number): boolean {
  return deltas[at] !== 0 || deltas[at + 1] !== 0 || deltas[at + 2] !== 0;
}
