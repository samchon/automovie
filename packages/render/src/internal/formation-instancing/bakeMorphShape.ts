import * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";

/**
 * Write the shape that the morph targets of a mesh give it now into an owned clone of its
 * geometry, and take the targets off.
 *
 * All members of a crowd share that shape. The sums are those of the vertex shader: a target
 * is a difference or, where the geometry says so, a whole shape that takes its share.
 */
export function bakeMorphShape(
  geometry: THREE.BufferGeometry,
  influences: readonly number[] = [],
): void {
  const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(geometry);
  const { morphAttributes, morphTargetsRelative } = geometry;
  if (influences.some((influence): boolean => influence !== 0)) {
    for (const [name, targets] of Object.entries(morphAttributes))
      shift(name, (values, size): void => {
        const own: number = morphTargetsRelative ? 1 : 1 - influences.reduce((sum, one) => sum + one, 0);
        for (let at: number = 0; at < values.length; ++at) values[at]! *= own;
        for (const [target, attribute] of targets!.entries()) {
          const influence: number = influences[target] ?? 0;
          if (influence === 0) continue;
          for (let at: number = 0; at < values.length; ++at)
            values[at]! += influence * readChannel(attribute, Math.floor(at / size), at % size);
        }
      });
    if (layout !== undefined) {
      const { posOffsets, posEntries, normOffsets, normEntries }: ISparseMorphLayout = layout;
      shift("position", (values): void =>
        addEntries(values, posOffsets, (at): number => posEntries[at]!));
      if (normOffsets !== null && normEntries !== null)
        shift("normal", (values): void =>
          addEntries(values, normOffsets, (at): number => THREE.DataUtils.fromHalfFloat(normEntries[at]!)));
    }
  }
  geometry.morphAttributes = {};

  /** Replace an attribute by its values in floats after a change. */
  function shift(
    name: string,
    change: (values: Float32Array<ArrayBuffer>, size: number) => void,
  ): void {
    const base: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined = geometry.getAttribute(name);
    if (base === undefined) return;
    const size: number = base.itemSize;
    const values: Float32Array<ArrayBuffer> = Float32Array.from(
      { length: base.count * size },
      (_, at): number => readChannel(base, Math.floor(at / size), at % size),
    );
    change(values, size);
    geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
  }

  /** Add the differences of each vertex, four numbers each of which the last names the target. */
  function addEntries(
    values: Float32Array,
    offsets: Uint32Array,
    read: (at: number) => number,
  ): void {
    for (let vertex: number = 0; 3 * vertex < values.length; ++vertex)
      for (let entry: number = offsets[vertex]!; entry < offsets[vertex + 1]!; ++entry) {
        const influence: number = influences[read(4 * entry + 3)] ?? 0;
        for (let axis: number = 0; axis < 3; ++axis)
          values[3 * vertex + axis]! += influence * read(4 * entry + axis);
      }
  }
}

/** Read one channel by the getters of the attribute, which decode what it packs. */
function readChannel(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  vertex: number,
  channel: number,
): number {
  return channel === 0
    ? attribute.getX(vertex)
    : channel === 1
      ? attribute.getY(vertex)
      : channel === 2
        ? attribute.getZ(vertex)
        : attribute.getW(vertex);
}
