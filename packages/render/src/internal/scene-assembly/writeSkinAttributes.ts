import * as THREE from "three";

import type { ISkinRest } from "./ISkinRest";
import type { IWriteSkinAttributesProps } from "./IWriteSkinAttributesProps";
import { createSkinRest } from "./createSkinRest";

/**
 * Upload a binding of any width: four influences of a vertex in the attributes
 * that three.js reads, the rest in a texture.
 *
 * A wider binding is sorted by falling weight, and equal weights keep their
 * order, so the attributes hold the four largest. A binding of four keeps its
 * own order and, when typed, its own arrays. A geometry whose vertices all fit
 * in the attributes gets no texture.
 *
 * @reference Google Filament at `4955d40`, filament/src/components/RenderableManager.cpp (`processBoneIndicesAndWights`), Apache-2.0: the first influences lie in the vertex and the others in a texture of pairs that the vertex addresses by its first pair and their number. The form only; https://github.com/google/filament
 */
export function writeSkinAttributes(props: IWriteSkinAttributesProps): void {
  const { geometry, binding, width, own }: IWriteSkinAttributesProps = props;
  const { boneIndices, weights } = binding;
  if (width === SLOTS) {
    // The base attribute keeps a typed array by reference, where the typed
    // subclasses would copy it element by element.
    geometry.setAttribute(
      "skinIndex",
      boneIndices instanceof Uint16Array
        ? new THREE.BufferAttribute(boneIndices, SLOTS)
        : new THREE.Uint16BufferAttribute(boneIndices, SLOTS),
    );
    geometry.setAttribute(
      "skinWeight",
      weights instanceof Float32Array
        ? new THREE.BufferAttribute(weights, SLOTS)
        : new THREE.Float32BufferAttribute(weights, SLOTS),
    );
    return;
  }
  const vertices: number = weights.length / width;
  const joints: Uint16Array = new Uint16Array(vertices * SLOTS);
  const shares: Float32Array = new Float32Array(vertices * SLOTS);
  const ranges: Float32Array = new Float32Array(vertices * 2);
  const rest: number[] = [];
  const slots: number[] = [];
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    slots.length = 0;
    for (let slot: number = vertex * width; slot < (vertex + 1) * width; ++slot)
      if (weights[slot] !== 0) slots.push(slot);
    joints[SLOTS * vertex] = boneIndices[vertex * width]!;
    slots.sort(
      (a: number, b: number): number => weights[b]! - weights[a]! || a - b,
    );
    ranges[2 * vertex] = rest.length / 2;
    slots.forEach((slot: number, rank: number): void => {
      if (rank < SLOTS) {
        joints[SLOTS * vertex + rank] = boneIndices[slot]!;
        shares[SLOTS * vertex + rank] = weights[slot]!;
      } else rest.push(boneIndices[slot]!, weights[slot]!);
    });
    ranges[2 * vertex + 1] = rest.length / 2 - ranges[2 * vertex]!;
  }
  geometry.setAttribute("skinIndex", new THREE.BufferAttribute(joints, SLOTS));
  geometry.setAttribute("skinWeight", new THREE.BufferAttribute(shares, SLOTS));
  if (rest.length === 0) return;
  const table: ISkinRest = own(createSkinRest(rest));
  geometry.setAttribute("skinRest", new THREE.BufferAttribute(ranges, 2));
  geometry.userData.automovieSkinRest = table;
  geometry.addEventListener("dispose", table.dispose);
}

/** Influences in the attributes that three.js reads. */
const SLOTS: number = 4;
