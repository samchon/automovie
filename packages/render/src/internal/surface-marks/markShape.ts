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
  const marks: ReturnType<typeof AutoMovieGeometrySurfaceMarks.prepare> = AutoMovieGeometrySurfaceMarks.prepare(
    {
      ...presses,
      positions: valuesOf(source.attributes.position!),
      normals: valuesOf(source.attributes.normal!),
      indices: source.index?.array ?? Uint32Array.from({ length: count }, (
        _,
        corner,
      ): number => corner),
    },
  );
  const { middles, indices, moved, read }: AutoMovieGeometrySurfaceMarks.IPrepared = marks.value;
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { itemSize: size }: { readonly itemSize: number } = attribute;
    const values: Float32Array = new Float32Array(
      size * (count + middles.length / 2),
    );
    values.set(valuesOf(attribute));
    for (let i: number = 0; 2 * i < middles.length; ++i)
      for (let axis: number = 0; axis < size; ++axis)
        values[size * (count + i) + axis] =
          (values[size * middles[2 *
            i]! +
            axis]! +
            values[size * middles[2 * i +
            1]! +
            axis]!) / 2;
    geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  geometry.setIndex([...indices]);
  geometry.normalizeNormals();
  geometry.computeBoundingSphere();
  source.dispose();
  show(geometry);

  const { position, normal }: THREE.NormalBufferAttributes = geometry.attributes;
  const positionAttr = position as THREE.BufferAttribute;
  const normalAttr = normal as THREE.BufferAttribute;
  positionAttr.onUpload((): void => {
    positionAttr.clearUpdateRanges();
  });
  normalAttr.onUpload((): void => {
    normalAttr.clearUpdateRanges();
  });
  const places: Float32Array = Float32Array.from(positionAttr.array);
  const ways: Float32Array = Float32Array.from(normalAttr.array);
  /** The corners of the triangles that a dent bends. Only their normals change. */
  const deep: ReadonlySet<number> = new Set(moved);
  const bent: Set<number> = new Set();
  for (let first: number = 0; first < indices.length; first += 3) {
    const corners: readonly number[] = [
      indices[first]!,
      indices[first + 1]!,
      indices[first + 2]!,
    ];
    if (corners.some((corner): boolean => deep.has(corner)))
      for (const corner of corners) bent.add(corner);
  }
  const positionRanges: readonly IUploadSpan[] = mergeVertexRanges(moved, 3);
  const normalRanges: readonly IUploadSpan[] = mergeVertexRanges(bent, 3);
  /** The corners of all triangles that meet at a bent corner, three to a triangle. */
  const near: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3)
    if (
      bent.has(indices[first]!) ||
      bent.has(indices[first + 1]!) ||
      bent.has(indices[first + 2]!)
    )
      near.push(indices[first]!, indices[first + 1]!, indices[first + 2]!);
  let drawn: Float32Array | null = null;
  return {
    errors: marks.success ? [] : marks.errors,
    draw: (second): void => {
      const depths: Float32Array = read(second);
      if (drawn && depths.every((depth, i): boolean => depth === drawn![i]))
        return;
      drawn = depths;
      for (const [i, corner] of moved.entries())
        positionAttr.setXYZ(
          corner,
          places[3 * corner]! - depths[i]! * ways[3 * corner]!,
          places[3 * corner + 1]! - depths[i]! * ways[3 * corner + 1]!,
          places[3 * corner + 2]! - depths[i]! * ways[3 * corner + 2]!,
        );
      shadeCorners(positionAttr, normalAttr, bent, near);
      if (positionRanges.length > 0) {
        positionAttr.clearUpdateRanges();
        for (const { start, count: span } of positionRanges)
          positionAttr.addUpdateRange(start, span);
        positionAttr.needsUpdate = true;
      }
      if (normalRanges.length > 0) {
        normalAttr.clearUpdateRanges();
        for (const { start, count: span } of normalRanges)
          normalAttr.addUpdateRange(start, span);
        normalAttr.needsUpdate = true;
      }
    },
  };
}

interface IUploadSpan {
  readonly start: number;
  readonly count: number;
}

/** Merge vertex indices into sorted contiguous float upload ranges. */
function mergeVertexRanges(
  corners: Iterable<number>,
  itemSize: number,
): readonly IUploadSpan[] {
  const sorted: number[] = [...new Set(corners)].sort((a, b): number => a - b);
  const spans: IUploadSpan[] = [];
  for (const corner of sorted) {
    const start: number = corner * itemSize;
    const last: IUploadSpan | undefined = spans.at(-1);
    if (last !== undefined && last.start + last.count === start)
      spans[spans.length - 1] = { start: last.start, count: last.count + itemSize };
    else spans.push({ start, count: itemSize });
  }
  return spans;
}

/**
 * Give corners the mean way of the triangles around them, each as heavy as its area, which is
 * what `computeVertexNormals` gives to all corners.
 *
 * @param near The corners of every triangle that meets one of them.
 */
function shadeCorners(
  position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  corners: ReadonlySet<number>,
  near: readonly number[],
): void {
  const [a, b, c]: readonly THREE.Vector3[] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  for (const corner of corners) normal.setXYZ(corner, 0, 0, 0);
  for (let first: number = 0; first < near.length; first += 3) {
    a!.fromBufferAttribute(position, near[first]!);
    b!.fromBufferAttribute(position, near[first + 1]!);
    c!.fromBufferAttribute(position, near[first + 2]!);
    c!.sub(b!).cross(a!.sub(b!));
    for (let at: number = first; at < first + 3; ++at) {
      const corner: number = near[at]!;
      if (corners.has(corner))
        normal.setXYZ(corner, normal.getX(corner) + c!.x, normal.getY(corner) + c!.y, normal.getZ(corner) + c!.z);
    }
  }
  for (const corner of corners) {
    a!.fromBufferAttribute(normal, corner).normalize();
    normal.setXYZ(corner, a!.x, a!.y, a!.z);
  }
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
