import { AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type { IAutoMovieGeometryError } from "@automovie/interface";
import * as THREE from "three";

import type { IRedrawnShape } from "../vessel-drawing/IRedrawnShape";

/**
 * Divide a drawn shape where solids press on it, and draw it at any second with the
 * depth that it has there. Everything that its corners carry goes on over the new ones.
 */
export function markShape(
  { rest, show }: Pick<IRedrawnShape, "rest" | "show">,
  presses: Omit<AutoMovieGeometrySurfaceMarks.IProps, "positions" | "normals" | "indices">,
): { readonly draw: (second: number) => void; readonly errors: readonly IAutoMovieGeometryError[] } {
  const source: THREE.BufferGeometry = rest.clone();
  if (!source.attributes.normal) source.computeVertexNormals();
  const count: number = source.attributes.position!.count;
  const marks: ReturnType<typeof AutoMovieGeometrySurfaceMarks.prepare> = AutoMovieGeometrySurfaceMarks.prepare({
    ...presses,
    positions: valuesOf(source.attributes.position!),
    normals: valuesOf(source.attributes.normal!),
    indices: source.index?.array ?? Uint32Array.from({ length: count }, (_, corner): number => corner),
  });
  const { middles, indices, moved, read }: AutoMovieGeometrySurfaceMarks.IPrepared = marks.value;
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { itemSize: size }: { readonly itemSize: number } = attribute;
    const values: Float32Array = new Float32Array(size * (count + middles.length / 2));
    values.set(valuesOf(attribute));
    for (let i: number = 0; 2 * i < middles.length; ++i)
      for (let axis: number = 0; axis < size; ++axis)
        values[size * (count + i) + axis] =
          (values[size * middles[2 * i]! + axis]! + values[size * middles[2 * i + 1]! + axis]!) / 2;
    geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  geometry.setIndex([...indices]);
  geometry.normalizeNormals();
  geometry.computeBoundingSphere();
  source.dispose();
  show(geometry);

  const { position, normal }: THREE.NormalBufferAttributes = geometry.attributes;
  const places: Float32Array = Float32Array.from(position!.array);
  const ways: Float32Array = Float32Array.from(normal!.array);
  /** The corners of the triangles that a dent bends. Only their normals change. */
  const deep: ReadonlySet<number> = new Set(moved);
  const bent: Set<number> = new Set();
  for (let first: number = 0; first < indices.length; first += 3) {
    const corners: readonly number[] = [indices[first]!, indices[first + 1]!, indices[first + 2]!];
    if (corners.some((corner): boolean => deep.has(corner)))
      for (const corner of corners) bent.add(corner);
  }
  let drawn: Float32Array | null = null;
  return {
    errors: marks.success ? [] : marks.errors,
    draw: (second): void => {
      const depths: Float32Array = read(second);
      if (drawn && depths.every((depth, i): boolean => depth === drawn![i])) return;
      drawn = depths;
      for (const [i, corner] of moved.entries())
        position!.setXYZ(
          corner,
          places[3 * corner]! - depths[i]! * ways[3 * corner]!,
          places[3 * corner + 1]! - depths[i]! * ways[3 * corner + 1]!,
          places[3 * corner + 2]! - depths[i]! * ways[3 * corner + 2]!,
        );
      geometry.computeVertexNormals();
      for (let corner: number = 0; 3 * corner < ways.length; ++corner)
        if (!bent.has(corner))
          normal!.setXYZ(corner, ways[3 * corner]!, ways[3 * corner + 1]!, ways[3 * corner + 2]!);
      position!.needsUpdate = true;
      normal!.needsUpdate = true;
    },
  };
}

/** The numbers of an attribute one after the other, whatever its storage is. */
function valuesOf(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): Float32Array {
  const { count, itemSize: size }: { readonly count: number; readonly itemSize: number } = attribute;
  const values: Float32Array = new Float32Array(size * count);
  for (let corner: number = 0; corner < count; ++corner)
    for (let axis: number = 0; axis < size; ++axis)
      values[size * corner + axis] = attribute.getComponent(corner, axis);
  return values;
}
