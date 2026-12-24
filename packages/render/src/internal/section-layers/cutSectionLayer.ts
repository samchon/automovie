import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshExtract,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshSectionChain,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import type { IAutoMovieRenderSectionLayer } from "../../scene/inspection/IAutoMovieRenderSectionLayer";
import type { ISectionFrame } from "./ISectionFrame";

/**
 * Cut one surface by a plane and give its contours in the plane's coordinates,
 * metres.
 *
 * The contours come from the shared mesh section, which counts a vertex on the
 * plane as above it and chains the cuts of the faces through their shared edges.
 * Only the faces at the plane are handed over, with the vertices at one place
 * joined.
 */
export function cutSectionLayer(
  { positions, indices }: IAutoMovieRenderSectionLayer,
  { origin, normal, across, along }: ISectionFrame,
): IAutoMovieMeshSectionChain[] {
  const [ox, oy, oz]: AutoMovieVector3Tuple = [
    origin[0] * MILLI,
    origin[1] * MILLI,
    origin[2] * MILLI,
  ];
  const height: Float64Array = new Float64Array(positions.length / 3);
  for (let i: number = 0; i < height.length; ++i)
    height[i] =
      (positions[3 * i]! * MILLI - ox) * normal[0] +
      (positions[3 * i + 1]! * MILLI - oy) * normal[1] +
      (positions[3 * i + 2]! * MILLI - oz) * normal[2];

  // The vertices of the faces at the plane, one row for each.
  const rows: Map<number, number> = new Map();
  const kept: number[] = [];
  const faces: number[] = [];
  function rowOf(vertex: number): number {
    const known: number | undefined = rows.get(vertex);
    if (known !== undefined) return known;
    const row: number = rows.size;
    rows.set(vertex, row);
    for (let axis: number = 0; axis < 3; ++axis)
      kept.push(positions[3 * vertex + axis]! * MILLI);
    return row;
  }
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c]: [number, number, number] = [
      indices[t]!,
      indices[t + 1]!,
      indices[t + 2]!,
    ];
    if (Math.min(height[a]!, height[b]!, height[c]!) > NEAR) continue;
    if (Math.max(height[a]!, height[b]!, height[c]!) < -NEAR) continue;
    faces.push(rowOf(a), rowOf(b), rowOf(c));
  }
  if (faces.length === 0) return [];
  // The copies of a texture's seam part by rounding, and one place is one vertex.
  const { vertices }: IAutoMovieWeldMeshVertices.IResult = AutoMovieGeometryMath.weldMeshVertices(
    kept,
  );
  const joined: number[] = [];
  for (const [row, vertex] of vertices.entries())
    if (vertex * 3 === joined.length)
      joined.push(kept[3 * row]!, kept[3 * row + 1]!, kept[3 * row + 2]!);
  const [section] = AutoMovieGeometryMeshExtract.outline(
    {
      positions: joined,
      indices: faces.map((row: number): number => vertices[row]!),
    },
    { origin: [ox, oy, oz], axes: [normal, across, along] },
    [0],
    0,
  );
  return section!.loops
    .filter(({ points }: IAutoMovieMeshSectionChain): boolean => points.length > 1)
    .map((
      { points, closed }: IAutoMovieMeshSectionChain,
    ): IAutoMovieMeshSectionChain => ({
      closed,
      points: points.map(([u, v]): [number, number] => [u / MILLI, v / MILLI]),
    }));
}

/** Millimetres per metre, for the unit of the mesh sections. */
const MILLI: number = 1000;

/**
 * Millimetres from the plane within which a face is handed to the section,
 * which decides by itself whether it crosses. Rounding of a height is smaller
 * for any place within 1,000 km of the plane's point.
 */
const NEAR: number = 1e-6;
