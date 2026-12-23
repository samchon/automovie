import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { SPARSE_MORPH_NORMAL_INDEX } from "./SPARSE_MORPH_NORMAL_INDEX";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Build per-target CSR support bitsets once per part from its immutable
 * template piece layouts so preflight validation rejects any nonzero
 * out-of-support position or normal delta in O(|delta|) with zero steady-state
 * allocations (#5154).
 */
export function buildPartMorphSupport(
  part: IPreparedShapePart,
): Map<string, IPartMorphSupport> {
  const words: number = Math.ceil(part.vertices / 32);
  const posByTarget: Map<string, Uint32Array> = new Map();
  const normByTarget: Map<string, Uint32Array> = new Map();
  for (const name of part.targetNames)
    posByTarget.set(name, new Uint32Array(words));

  for (const piece of part.pieces) {
    const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
      piece.geometry,
    );
    if (layout === undefined) continue;
    const sourceVertices: Int32Array | undefined =
      piece.geometry.userData.automovieSourceVertices as Int32Array | undefined;
    const vertexCount: number = layout.vertexCount;

    const posOffsets: Uint32Array = layout.posOffsets;
    const posEntries: Float32Array = layout.posEntries;
    for (let local: number = 0; local < vertexCount; ++local) {
      const start: number = posOffsets[local]!;
      const end: number = posOffsets[local + 1]!;
      if (start === end) continue;
      const v: number = sourceVertices?.[local] ?? local;
      const word: number = v >>> 5;
      const mask: number = 1 << (v & 31);
      for (let e: number = start; e < end; ++e) {
        const targetIndex: number = Math.round(posEntries[e * 4 + 3]!);
        const name: string | undefined = layout.names[targetIndex];
        if (name === undefined) continue;
        let bits: Uint32Array | undefined = posByTarget.get(name);
        if (bits === undefined) {
          bits = new Uint32Array(words);
          posByTarget.set(name, bits);
        }
        bits[word] = bits[word]! | mask;
      }
    }

    if (
      layout.hasNormals &&
      layout.normOffsets !== null &&
      layout.normEntries !== null
    ) {
      const normOffsets: Uint32Array = layout.normOffsets;
      const normEntries: Uint16Array = layout.normEntries;
      for (let local: number = 0; local < vertexCount; ++local) {
        const start: number = normOffsets[local]!;
        const end: number = normOffsets[local + 1]!;
        if (start === end) continue;
        const v: number = sourceVertices?.[local] ?? local;
        const word: number = v >>> 5;
        const mask: number = 1 << (v & 31);
        for (let e: number = start; e < end; ++e) {
          const targetIndex: number = SPARSE_MORPH_NORMAL_INDEX.read(
            normEntries[e * 4 + 3]!,
            layout.targetCount,
          );
          const name: string | undefined = layout.names[targetIndex];
          if (name === undefined) continue;
          let bits: Uint32Array | undefined = normByTarget.get(name);
          if (bits === undefined) {
            bits = new Uint32Array(words);
            normByTarget.set(name, bits);
          }
          bits[word] = bits[word]! | mask;
        }
      }
    }
  }

  const support: Map<string, IPartMorphSupport> = new Map();
  for (const [name, posBits] of posByTarget) {
    support.set(name, {
      posBits,
      normBits: normByTarget.get(name) ?? null,
    });
  }
  return support;
}
