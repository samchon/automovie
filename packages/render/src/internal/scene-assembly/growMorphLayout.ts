import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { SPARSE_MORPH_NORMAL_INDEX } from "./SPARSE_MORPH_NORMAL_INDEX";
import { buildSparseMorphLayout } from "./buildSparseMorphLayout";

/**
 * Build the layout of one geometry again with room for more moved vertices.
 *
 * Every entry of the current layout stays with its value, zero included, so a
 * vertex that a drag has once moved needs no new layout when it moves again.
 * The added entries are zero. A target that the geometry did not carry comes
 * after the ones it had, whose indices do not change.
 *
 * @param current The layout to extend, if the geometry has one.
 * @param vertexCount Vertices of the geometry.
 * @param sourceVertices The part vertex of each vertex, absent for identity.
 * @param grown The part vertices to add, by target name.
 * @returns The new layout, or undefined when no added vertex is in the geometry.
 */
export function growMorphLayout(
  current: ISparseMorphLayout | undefined,
  vertexCount: number,
  sourceVertices: Int32Array | undefined,
  grown: ReadonlyMap<string, IPartMorphSupport>,
): ISparseMorphLayout | undefined {
  const names: string[] = [...(current?.names ?? [])];
  const nameIndices: Map<string, number> = new Map();
  for (let i: number = 0; i < names.length; ++i) {
    if (!nameIndices.has(names[i]!)) nameIndices.set(names[i]!, i);
  }
  const added: [number, IPartMorphSupport][] = [];
  for (const [name, support] of grown) {
    let reaches: boolean = false;
    for (let local: number = 0; local < vertexCount && !reaches; ++local) {
      const v: number = sourceVertices?.[local] ?? local;
      reaches =
        carriesVertex(support.posBits, v) || carriesVertex(support.normBits, v);
    }
    if (!reaches) continue;
    let known: number | undefined = nameIndices.get(name);
    if (known === undefined) {
      known = names.length;
      names.push(name);
      nameIndices.set(name, known);
    }
    added.push([known, support]);
  }
  if (added.length === 0) return undefined;

  const targets: IGrowingTarget[] = names.map(
    (name: string): IGrowingTarget => ({
      name,
      indices: [],
      positions: [],
      normals: [],
    }),
  );
  for (let local: number = 0; local < vertexCount; ++local) {
    if (current !== undefined) {
      for (
        let e: number = current.posOffsets[local]!;
        e < current.posOffsets[local + 1]!;
        ++e
      ) {
        const from: number = 4 * e;
        writeTriple(
          targets[Math.round(current.posEntries[from + 3]!)]!,
          local,
          "positions",
          current.posEntries[from]!,
          current.posEntries[from + 1]!,
          current.posEntries[from + 2]!,
        );
      }
      if (current.normOffsets !== null && current.normEntries !== null)
        for (
          let e: number = current.normOffsets[local]!;
          e < current.normOffsets[local + 1]!;
          ++e
        ) {
          const from: number = 4 * e;
          writeTriple(
            targets[
              SPARSE_MORPH_NORMAL_INDEX.read(
                current.normEntries[from + 3]!,
                current.targetCount,
              )
            ]!,
            local,
            "normals",
            THREE.DataUtils.fromHalfFloat(current.normEntries[from]!),
            THREE.DataUtils.fromHalfFloat(current.normEntries[from + 1]!),
            THREE.DataUtils.fromHalfFloat(current.normEntries[from + 2]!),
          );
        }
    }
    const v: number = sourceVertices?.[local] ?? local;
    for (const [index, support] of added) {
      if (carriesVertex(support.posBits, v))
        writeTriple(targets[index]!, local, "positions", 0, 0, 0);
      if (carriesVertex(support.normBits, v))
        writeTriple(targets[index]!, local, "normals", 0, 0, 0);
    }
  }
  return buildSparseMorphLayout(targets, vertexCount);
}

/** A target whose rows are filled in vertex order. */
interface IGrowingTarget extends IAutoMovieMeshMorphTarget {
  readonly indices: number[];
  readonly positions: number[];
  readonly normals: number[];
}

/**
 * Stands for a zero that must have an entry: a layout drops exact zeros, and
 * this one is zero again in the 32 and 16 bits that the entry is stored in.
 */
const KEPT_ZERO: number = Number.MIN_VALUE;

function writeTriple(
  target: IGrowingTarget,
  local: number,
  channel: "positions" | "normals",
  x: number,
  y: number,
  z: number,
): void {
  if (target.indices.at(-1) !== local) {
    target.indices.push(local);
    target.positions.push(0, 0, 0);
    target.normals.push(0, 0, 0);
  }
  const values: number[] = target[channel];
  const at: number = values.length - 3;
  // An entry that the layout already had keeps its value.
  if (values[at] !== 0 || values[at + 1] !== 0 || values[at + 2] !== 0) return;
  values[at] = x === 0 && y === 0 && z === 0 ? KEPT_ZERO : x;
  values[at + 1] = y;
  values[at + 2] = z;
}

function carriesVertex(bits: Uint32Array, vertex: number): boolean {
  return ((bits[vertex >>> 5]! >>> (vertex & 31)) & 1) === 1;
}
