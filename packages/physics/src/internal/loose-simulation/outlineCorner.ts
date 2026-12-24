import { AutoMovieGeometryMath as Math3, AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { AutoMovieVector3Tuple as Way } from "@automovie/interface";

/** What one corner of a solid has of the outline that is seen along a direction. */
interface IOutlined {
  /** Its part of the faces, square metres. */
  readonly area: number;

  /** Its part of the rounded edges, metres. */
  readonly edge: number;

  /** Its part of the rounded corners, 1 for all of them. */
  readonly round: number;
}

/** The normals across an edge, from the face on its left to the one on its right. */
interface IBend {
  readonly from: Way;

  /** The normal a quarter turn beyond the first. */
  readonly out: Way;

  /** Radians between both faces. */
  readonly angle: number;

  /** Metres. */
  readonly length: number;
}

/**
 * Read which part of the outline of a convex solid belongs to each of its corners, seen along a
 * direction.
 *
 * A solid that is grown by a radius shows its faces, a strip of a cylinder at each edge and a
 * piece of a ball at each corner. The normals of the faces beside them tell which strip and which
 * piece. Each counts as it is seen, and only what looks along the direction. A face and an edge
 * give their corners equal parts. The pieces of all corners make up one ball.
 *
 * @param way The unit direction in the axes of the solid.
 * @reference Schneider, Convex Bodies: The Brunn-Minkowski Theory, the normal cones of the faces,
 *   edges and corners of a polytope that is grown by a ball.
 */
export function outlineCorner({ count, vertices, faces, starts, loops }: Separation.ISeparationCore, way: Way): readonly IOutlined[] {
  if (count === 1) return [{ area: 0, edge: 0, round: 1 }];
  function apart(a: number, b: number): Way {
    return [vertices[3 * b] - vertices[3 * a], vertices[3 * b + 1] - vertices[3 * a + 1], vertices[3 * b + 2] - vertices[3 * a + 2]];
  }
  if (starts.length < 2) {
    const line: Way = apart(0, 1);
    const long: number = Vector.norm(line);
    const along: number = Vector.dot(line, way) / long;
    const seen: number = long * Math.sqrt(Math.max(0, 1 - along * along));
    // Half a ball at each end, and a strip on both sides of the line.
    return [-1, 1].map((sign) => ({ area: 0, edge: seen, round: (1 + sign * along) / 2 }));
  }

  function loopOf(face: number): Int32Array {
    return loops.subarray(starts[face], starts[face + 1]);
  }
  function normalOf(face: number): Way {
    return [faces[4 * face], faces[4 * face + 1], faces[4 * face + 2]];
  }
  const out: { area: number; edge: number; round: number }[] = Array.from({ length: count }, () => ({ area: 0, edge: 0, round: 0 }));
  /** The face on the left of the way from one corner to the next. */
  const lefts: Map<number, number> = new Map();
  for (let face: number = 0; face + 1 < starts.length; ++face) {
    const loop: Int32Array = loopOf(face);
    for (const [k, corner] of loop.entries()) lefts.set(corner * count + loop[(k + 1) % loop.length], face);
    const even: number = Vector.dot(normalOf(face), way);
    if (even <= 0) continue;
    let sum: Way = [0, 0, 0];
    for (let k: number = 1; k + 1 < loop.length; ++k) sum = Vector.add(sum, Vector.cross(apart(loop[0], loop[k]), apart(loop[0], loop[k + 1])));
    for (const corner of loop) out[corner].area += (even * Vector.norm(sum)) / 2 / loop.length;
  }
  function bendOf(a: number, b: number): IBend {
    const line: Way = apart(a, b);
    const length: number = Vector.norm(line);
    const [from, to]: readonly Way[] = [normalOf(lefts.get(a * count + b)!), normalOf(lefts.get(b * count + a)!)];
    const beside: Way = Vector.cross(Vector.scale(line, 1 / length), from);
    return { from, out: beside, length, angle: Math.abs(Math3.atan2(Vector.dot(to, beside), Vector.dot(to, from))) };
  }

  const ends: Map<number, number> = new Map();
  for (const key of lefts.keys()) {
    const [a, b]: [number, number] = [Math.floor(key / count), key % count];
    if (!ends.has(a)) ends.set(a, b);
    if (a > b) continue;
    const { from, out: beside, angle, length } = bendOf(a, b);
    const seen: number = (length * lookAlong(Vector.dot(from, way), Vector.dot(beside, way), angle)) / 2;
    out[a].edge += seen;
    out[b].edge += seen;
  }
  for (const [corner, begin] of ends) {
    // The normals around the corner, with one between each two so that no way goes half around.
    const ring: Way[] = [];
    let end: number = begin;
    do {
      const { from, out: beside, angle } = bendOf(corner, end);
      ring.push(from, Vector.add(Vector.scale(from, Math3.cos(angle / 2)), Vector.scale(beside, Math3.sin(angle / 2))));
      // The face beyond that edge comes in along it and leaves along the next one.
      const loop: Int32Array = loopOf(lefts.get(end * count + corner)!);
      end = loop[(loop.indexOf(corner) + 1) % loop.length];
    } while (end !== begin);
    out[corner].round = seeRing(ring, way);
  }
  return out;
}

/** Sum of the cosines to a direction over an arc of normals, where they are above 0. */
function lookAlong(near: number, far: number, angle: number): number {
  function sum(at: number): number {
    return near * Math3.sin(at) - far * Math3.cos(at);
  }
  const last: number = near * Math3.cos(angle) + far * Math3.sin(angle);
  if (near <= 0 && last <= 0) return 0;
  if (near >= 0 && last >= 0) return sum(angle) - sum(0);
  // An arc of half a turn at most crosses the edge of what is seen once.
  return near > 0 ? sum(Math3.atan2(near, -far)) - sum(0) : sum(angle) - sum(Math3.atan2(-near, far));
}

/** Part of a ball, as it is seen along a direction, whose normals lie in a ring. */
function seeRing(ring: readonly Way[], way: Way): number {
  const kept: Way[] = [];
  for (const [k, from] of ring.entries()) {
    const to: Way = ring[(k + 1) % ring.length];
    const [near, far]: [number, number] = [Vector.dot(from, way), Vector.dot(to, way)];
    if (near >= 0) kept.push(from);
    if (near * far >= 0) continue;
    const cut: Way = Vector.add(Vector.scale(from, Math.abs(far)), Vector.scale(to, Math.abs(near)));
    kept.push(Vector.scale(cut, 1 / Vector.norm(cut)));
  }
  let sum: number = 0;
  for (const [k, from] of kept.entries()) {
    const to: Way = kept[(k + 1) % kept.length];
    const across: Way = Vector.cross(from, to);
    const size: number = Vector.norm(across);
    if (size > 0) sum += (Math3.atan2(size, Vector.dot(from, to)) * Vector.dot(across, way)) / size;
  }
  return Math.abs(sum) / 2 / Math.PI;
}
