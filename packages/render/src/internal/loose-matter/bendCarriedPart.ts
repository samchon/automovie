import type {
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import * as THREE from "three";

import type { ICollisionTriangleSurface } from "../collision-inspection/ICollisionTriangleSurface";
import { buildTriangleHierarchy } from "../collision-inspection/buildTriangleHierarchy";
import { nearestSurfaceTriangle } from "../collision-inspection/nearestSurfaceTriangle";
import type { ICarriedPart } from "./ICarriedPart";
import { cordSegments } from "./cordSegments";
import { cutPaint } from "./cutPaint";
import { looseVolume } from "./looseVolume";
import { matrixIn } from "./matrixIn";
import { pointNormals } from "./pointNormals";

/**
 * Bend a drawn part with the matter on which it lies, such as a tape on a net or a print
 * on a flag.
 *
 * Each vertex follows the nearest place on the matter at rest and keeps its offset from
 * there. The offset turns with the matter: by the normal and one side of its triangle, and
 * on a cord by the least turn of its direction. The part bends as finely as its own
 * vertices stand. After a cut the nearest place is found anew among the cells that are left.
 *
 * @param mesh The mesh at rest. It shows bent copies of its geometry while points are drawn.
 * @param rest The points at rest, in the axes of the object.
 */
export function bendCarriedPart(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  object: THREE.Object3D,
  mesh: THREE.Mesh,
  rest: Float32Array,
): ICarriedPart {
  const straight: THREE.BufferGeometry =
    (mesh.userData[STRAIGHT] as THREE.BufferGeometry | undefined) ??
      mesh.geometry;
  if (mesh.geometry !== straight) mesh.geometry.dispose();
  mesh.geometry = straight;
  mesh.userData[STRAIGHT] = straight;

  const { count }: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    straight.getAttribute("position");
  const toObject: THREE.Matrix4 = matrixIn(object, mesh);
  const upright: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(toObject);
  const vertices: readonly THREE.Vector3[] = Array.from(
    { length: count },
    (_: unknown, i: number): THREE.Vector3 =>
      mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(toObject),
  );
  const normals: readonly THREE.Vector3[] | null = straight.hasAttribute("normal")
    ? vertices.map((_: unknown, i: number): THREE.Vector3 => new THREE.Vector3()
      .fromBufferAttribute(straight.getAttribute("normal"), i).applyMatrix3(upright))
    : null;
  const tangents: readonly THREE.Vector3[] | null = straight.hasAttribute("tangent")
    ? vertices.map((_: unknown, i: number): THREE.Vector3 => new THREE.Vector3()
      .fromBufferAttribute(straight.getAttribute("tangent"), i).transformDirection(toObject))
    : null;

  let bent: THREE.BufferGeometry | null = null;

  /** Hold each vertex at its nearest place on some cells. */
  function hold(cells: Uint32Array | null, places: Float32Array): IHold | null {
    const triangles: Uint32Array = facesOf(loose, cells, places);
    if (triangles.length === 0) return null;
    const surface: ICollisionTriangleSurface = {
      values: Array.from(
        { length: places.length / 3 },
        (_: unknown, i: number): THREE.Vector3 =>
          new THREE.Vector3().fromArray(places, 3 * i),
      ),
      triangles,
    };
    const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(
      surface,
    );
    const corners: Uint32Array = new Uint32Array(3 * count);
    const shares: Float64Array = new Float64Array(3 * count);
    const triangle: THREE.Triangle = new THREE.Triangle();
    const line: THREE.Line3 = new THREE.Line3();
    const at: THREE.Vector3 = new THREE.Vector3();
    const share: THREE.Vector3 = new THREE.Vector3();
    for (const [i, vertex] of vertices.entries()) {
      const { ordinal }: ReturnType<typeof nearestSurfaceTriangle> = nearestSurfaceTriangle(
        surface,
        hierarchy,
        vertex,
      );
      const [a, b, c]: Uint32Array = triangles.subarray(
        3 * ordinal,
        3 * ordinal + 3,
      );
      triangle.set(
        surface.values[a!]!,
        surface.values[b!]!,
        surface.values[c!]!,
      );
      // A piece of a cord, like a triangle without an area, is the line of its first side.
      if (
        !triangle.getBarycoord(triangle.closestPointToPoint(vertex, at), share)
      ) {
        const along: number =
          line.set(triangle.a, triangle.b).closestPointToPointParameter(vertex, true) ||
            0;
        share.set(1 - along, along, 0);
      }
      corners.set([a!, b!, c!], 3 * i);
      share.toArray(shares, 3 * i);
    }
    const reach: number = triangles.reduce(
      (most: number, one: number): number => Math.max(most, one + 1),
      0,
    );
    const held: IHold = {
      triangles,
      reach,
      corners,
      shares,
      frames: new Float64Array(4 * count),
      offsets: new Float64Array(3 * count),
    };
    const read: ReturnType<typeof prepareRead> = prepareRead(
      loose.type,
      held,
      places,
    );
    const turn: THREE.Quaternion = new THREE.Quaternion();
    for (const [i, vertex] of vertices.entries()) {
      read(i, at, turn);
      vertex.clone().sub(at).toArray(held.offsets, 3 * i);
      turn.toArray(held.frames, 4 * i);
    }
    return held;
  }

  const base: IHold | null = hold(null, rest);
  return {
    learn: (
      blocks: readonly IAutoMovieStagedLoose[],
    ): ReturnType<ICarriedPart["learn"]> => {
      let last: Float32Array = rest;
      let cells: Uint32Array | null = null;
      const holds: Map<Uint32Array | null, IHold | null> = new Map([
        [null, base],
      ]);
      for (const block of blocks) {
        cells = block.cells ?? cells;
        if (block.from) last = originsOf(last, block.from, block.points);
        if (!holds.has(cells)) holds.set(cells, hold(cells, last));
      }
      return (
        points: Float32Array | null,
        key: Uint32Array | null,
        across?: Float32Array,
      ): boolean =>
        write(points, holds.get(key) ?? null, across);
    },
    dispose: (): void => bent?.dispose(),
  };
  function write(
    points: Float32Array | null,
    held: IHold | null,
    across?: Float32Array,
  ): boolean {
    if (points === null) {
      mesh.geometry = straight;
      return true;
    }
    if (held === null) return false;
    // The motion was not prepared, and its points are not those that are known.
    if (3 * held.reach > points.length) return true;
    bent ??= copyOf(straight);
    mesh.geometry = bent;
    const toMesh: THREE.Matrix4 = matrixIn(object, mesh);
    const back: THREE.Matrix3 = new THREE.Matrix3().setFromMatrix4(toMesh).transpose();
    toMesh.invert();
    const read: ReturnType<typeof prepareRead> = prepareRead(
      loose.type,
      held,
      points,
      across,
    );
    const { position, normal, tangent }: THREE.BufferGeometry["attributes"] = bent.attributes;
    const at: THREE.Vector3 = new THREE.Vector3();
    const one: THREE.Vector3 = new THREE.Vector3();
    const turn: THREE.Quaternion = new THREE.Quaternion();
    const still: THREE.Quaternion = new THREE.Quaternion();
    for (let i: number = 0; i < count; ++i) {
      read(i, at, turn);
      if (loose.type === "cord") {
        // Only the direction of a cord is known, so the frame is one of its lengthwise axis.
        one.set(1, 0, 0).applyQuaternion(turn);
        turn.setFromUnitVectors(
          new THREE.Vector3(1, 0, 0).applyQuaternion(
            still.fromArray(held.frames, 4 * i),
          ),
          one,
        );
      } else turn.multiply(still.fromArray(held.frames, 4 * i).conjugate());
      one.fromArray(held.offsets, 3 * i).applyQuaternion(turn).add(at).applyMatrix4(
        toMesh,
      );
      position!.setXYZ(i, one.x, one.y, one.z);
      if (normals) {
        one.copy(normals[i]!).applyQuaternion(turn).applyMatrix3(back).normalize();
        normal!.setXYZ(i, one.x, one.y, one.z);
      }
      if (tangents) {
        one.copy(tangents[i]!).applyQuaternion(turn).transformDirection(toMesh);
        tangent!.setXYZ(i, one.x, one.y, one.z);
      }
    }
    for (const attribute of [position, normal, tangent])
      if (attribute) attribute.needsUpdate = true;
    bent.boundingBox = null;
    bent.computeBoundingSphere();
    return true;
  }
}

/** The mark that keeps the geometry of a part that is shown bent. */
const STRAIGHT: string = "automovieCarriedStraight";

/** Where the vertices of a part lie on some cells. */
interface IHold {
  /** Three point numbers for each triangle. A piece of a cord repeats its second point. */
  readonly triangles: Uint32Array;
  /** One more than the greatest point number. */
  readonly reach: number;
  /** For each vertex the three points that hold it. */
  readonly corners: Uint32Array;
  /** Their shares, which sum to 1. */
  readonly shares: Float64Array;
  /** The attitude of the matter there at rest, x, y, z, w. */
  readonly frames: Float64Array;
  /** The vertex from its place on the matter at rest. */
  readonly offsets: Float64Array;
}

/**
 * Read the place on the matter that holds a vertex, and the attitude of the matter there.
 *
 * @param across The normal of the matter at each point, where its surface worked it out.
 */
function prepareRead(
  type: "sheet" | "cord" | "volume",
  { triangles, corners, shares }: IHold,
  points: Float32Array,
  across?: Float32Array,
): (vertex: number, at: THREE.Vector3, turn: THREE.Quaternion) => void {
  // What leads the frame at each point: the normal of a surface, the direction of a cord.
  const leads: Float32Array =
    type === "cord"
      ? directions(points, triangles)
      : (across ?? pointNormals(points, triangles));
  const [lead, side, third, one]: readonly THREE.Vector3[] =
    Array.from({ length: 4 }, (): THREE.Vector3 => new THREE.Vector3());
  const basis: THREE.Matrix4 = new THREE.Matrix4();
  return (vertex: number, at: THREE.Vector3, turn: THREE.Quaternion): void => {
    at.set(0, 0, 0);
    lead!.set(0, 0, 0);
    for (let corner: number = 0; corner < 3; ++corner) {
      const point: number = 3 * corners[3 * vertex + corner]!;
      const share: number = shares[3 * vertex + corner]!;
      at.addScaledVector(one!.fromArray(points, point), share);
      lead!.addScaledVector(one!.fromArray(leads, point), share);
    }
    if (lead!.lengthSq() === 0) lead!.set(1, 0, 0);
    lead!.normalize();
    if (type === "cord") {
      turn.setFromUnitVectors(side!.set(1, 0, 0), lead!);
      return;
    }
    side!.fromArray(points, 3 * corners[3 * vertex + 1]!)
      .sub(one!.fromArray(points, 3 * corners[3 * vertex]!));
    side!.addScaledVector(lead!, -side!.dot(lead!));
    // A side that stands along the normal of a crushed triangle gives no attitude of its own.
    if (side!.lengthSq() === 0)
      side!.set(0, 0, 0).setComponent(Math.abs(lead!.x) < 0.5 ? 0 : 1, 1).cross(lead!);
    side!.normalize();
    third!.crossVectors(lead!, side!);
    turn.setFromRotationMatrix(basis.makeBasis(side!, third!, lead!));
  };
}

/** The direction of a cord at each of its points, along the pieces beside it. */
function directions(points: Float32Array, pieces: Uint32Array): Float32Array {
  const sums: Float32Array = new Float32Array(points.length);
  const [from, to]: readonly THREE.Vector3[] = [
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  for (let first: number = 0; first < pieces.length; first += 3) {
    const ends: readonly number[] = [pieces[first]!, pieces[first + 1]!];
    to!.fromArray(points, 3 * ends[1]!).sub(from!.fromArray(points, 3 * ends[0]!)).normalize();
    for (const end of ends)
      from!.fromArray(sums, 3 * end).add(to!).toArray(sums, 3 * end);
  }
  return sums;
}

/** The surface of the matter, or its line, as three point numbers for each piece. */
function facesOf(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  cells: Uint32Array | null,
  places: Float32Array,
): Uint32Array {
  if (loose.type === "sheet") return Uint32Array.from(cells ?? loose.triangles);
  if (loose.type === "volume") {
    const { points, triangles }: ReturnType<typeof looseVolume> = looseVolume(
      cells ?? loose.tetrahedra,
      places,
    );
    return Uint32Array.from(
      triangles,
      (vertex: number): number => points[vertex]!,
    );
  }
  const ends: ArrayLike<number> = cells ??
    cordSegments(loose, places.length / 3);
  return Uint32Array.from(
    { length: (3 * ends.length) / 2 },
    (_: unknown, at: number): number => ends[2 * Math.floor(at / 3) + Math.min(1, at % 3)]!,
  );
}

/** Where the points of a changed part stand at rest, by the points that they come from. */
function originsOf(
  rest: Float32Array,
  from: IAutoMovieStagedLoose.IOrigins,
  count: number,
): Float32Array {
  return cutPaint(
    [{ name: "position", size: 3, sides: [rest] }],
    from,
    count,
  )[0]!.sides[0]!;
}

/** A copy whose vertices can move every frame. Its shape is the one that the mesh shows, without morph targets. */
function copyOf(straight: THREE.BufferGeometry): THREE.BufferGeometry {
  const copy: THREE.BufferGeometry = straight.clone();
  copy.morphAttributes = {};
  for (const name of ["position", "normal", "tangent"]) {
    const old: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      straight.attributes[name];
    if (!old) continue;
    const { itemSize, count }: typeof old = old;
    const made: THREE.BufferAttribute =
      new THREE.BufferAttribute(new Float32Array(itemSize * count), itemSize);
    for (let i: number = 0; i < count; ++i)
      for (let part: number = 0; part < itemSize; ++part)
        made.setComponent(i, part, old.getComponent(i, part));
    copy.setAttribute(name, made.setUsage(THREE.DynamicDrawUsage));
  }
  return copy;
}
