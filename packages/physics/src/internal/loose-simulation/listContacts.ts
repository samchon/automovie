import type { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClippedCorner } from "./IClippedCorner";
import type { ILooseContact } from "./ILooseContact";
import { clipFace } from "./clipFace";

/** Share of its length by which a direction may miss the normal of a face, 0.08 degrees. */
const FACE: number = 1 / 1_048_576;

/** Metres by which a list of points may miss the deepest one, from the error of a distance. */
const NEAR: number = 1 / 1_048_576;

/**
 * List the points at which two convex solids lie on each other.
 *
 * If the direction in which they part soonest is the normal of a face, the face, edge or
 * corner of the other one is cut to what lies over it, and each corner of the rest is a
 * point with its own depth. Else two edges cross, or something round touches, and the
 * nearest point is the only one. The second solid gives the face when both do, so a body
 * that lies flat keeps the same points.
 *
 * @param a First solid, or `null` when it has no corners.
 * @param from Its frame.
 * @param b Second solid.
 * @param to Its frame.
 * @reference Jolt Physics, `ManifoldBetweenTwoFaces.cpp`: the face of one solid is cut to
 *   the one of the other. All corners are kept here, so none of them jumps.
 */
export function listContacts(
  a: Separation.ISeparationCore | null,
  from: Float64Array,
  b: Separation.ISeparationCore | null,
  to: Float64Array,
  { distance, normal, pointA, pointB }: AutoMoviePhysicsClearanceReading.IReading,
): readonly ILooseContact[] {
  const way: readonly [number, number, number] = [normal.x, normal.y, normal.z];
  const single: ILooseContact = {
    id: -1, normal: way, depth: -distance, place: [(pointA.x + pointB.x) / 2, (pointA.y + pointB.y) / 2, (pointA.z + pointB.z) / 2],
    area: 0, edge: 0, round: 1, radius: a && b ? (a.radius * b.radius) / (a.radius + b.radius || 1) : (a ?? b)?.radius ?? 0,
  };
  if (!a || !b) return [single];
  const [first, second]: readonly IFaced[] = [findFace(a, from, way, 1), findFace(b, to, way, -1)];
  const [base, top, side]: readonly [IFaced, IFaced, 1 | -1] = second.even >= 1 - FACE ? [second, first, -1] : [first, second, 1];
  if (base.even < 1 - FACE) return [single];

  const face: readonly (readonly [number, number, number])[] = cornersOf(base).map(({ place }) => place);
  const own: readonly { readonly corner: number; readonly place: readonly [number, number, number] }[] = cornersOf(top);
  const edges: number = own.length;
  const kept: readonly IClippedCorner[] = clipFace(
    own.map(({ corner, place }, k) => ({ corner, place, before: (k + edges - 1) % edges, behind: k })), face, base.normal, edges);
  const [nx, ny, nz] = base.normal;
  const all: number = edges + face.length;
  // Area and edge of what is left, whose corners all bear the same part of it.
  let [double, around]: [number, number] = [0, 0];
  for (const [k, { place: [x, y, z] }] of kept.entries()) {
    const [u, v, w]: readonly number[] = kept[(k + 1) % kept.length].place;
    const [i, j, l]: readonly number[] = kept[0].place;
    around += Math.sqrt((u - x) ** 2 + (v - y) ** 2 + (w - z) ** 2);
    double += nx * ((y - j) * (w - l) - (z - l) * (v - j)) + ny * ((z - l) * (u - i) - (x - i) * (w - l)) + nz * ((x - i) * (v - j) - (y - j) * (u - i));
  }
  const found: ILooseContact[] = kept.map(({ corner, place, before, behind }): ILooseContact => {
    const rise: number = nx * (place[0] - face[0][0]) + ny * (place[1] - face[0][1]) + nz * (place[2] - face[0][2]);
    const depth: number = base.core.radius + top.core.radius - rise;
    // Between the surface of the one and that of the other.
    const down: number = top.core.radius - depth / 2;
    const code: number = corner >= 0 ? corner
      : top.core.count + (top.face * (base.core.starts.length - 1) + base.face) * all * all + before * all + behind;
    return {
      id: 2 * code + (side > 0 ? 1 : 0), depth, normal: [side * nx, side * ny, side * nz],
      place: [place[0] - down * nx, place[1] - down * ny, place[2] - down * nz],
      area: Math.abs(double) / 2 / kept.length, edge: around / kept.length, round: 1 / kept.length, radius: top.core.radius,
    };
  });
  if (!found.some(({ depth }) => depth >= -distance - NEAR)) found.push(single);
  return found;
}

/** The face of a solid that looks most in a direction. */
interface IFaced {
  readonly core: Separation.ISeparationCore;
  readonly frame: Float64Array;

  /** Its number, or 0 for a solid without faces. */
  readonly face: number;

  /** Its outward unit normal in the world. */
  readonly normal: readonly [number, number, number];

  /** Cosine of the angle between both, -1 for a solid without faces. */
  readonly even: number;
}

function findFace(core: Separation.ISeparationCore, frame: Float64Array, way: readonly number[], sign: number): IFaced {
  let best: IFaced = { core, frame, face: 0, normal: [0, 0, 0], even: -1 };
  for (let face: number = 0; face + 1 < core.starts.length; ++face) {
    const normal: readonly [number, number, number] = turn(frame, core.faces[4 * face], core.faces[4 * face + 1], core.faces[4 * face + 2]);
    const even: number = sign * (normal[0] * way[0] + normal[1] * way[1] + normal[2] * way[2]);
    if (even > best.even) best = { core, frame, face, normal, even };
  }
  return best;
}

/** The corners of a face in the world, or all corners of a solid that has no faces. */
function cornersOf({ core, frame, face }: IFaced): readonly { readonly corner: number; readonly place: readonly [number, number, number] }[] {
  const numbers: readonly number[] = core.starts.length > 1
    ? [...core.loops.subarray(core.starts[face], core.starts[face + 1])] : Array.from({ length: core.count }, (_, corner) => corner);
  return numbers.map((corner) => {
    const [x, y, z] = turn(frame, core.vertices[3 * corner], core.vertices[3 * corner + 1], core.vertices[3 * corner + 2]);
    return { corner, place: [frame[0] + x, frame[1] + y, frame[2] + z] };
  });
}

function turn(frame: Float64Array, x: number, y: number, z: number): readonly [number, number, number] {
  return [
    frame[3] * x + frame[4] * y + frame[5] * z, frame[6] * x + frame[7] * y + frame[8] * z, frame[9] * x + frame[10] * y + frame[11] * z,
  ];
}
