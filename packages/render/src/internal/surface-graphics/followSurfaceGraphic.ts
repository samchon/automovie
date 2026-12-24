import * as THREE from "three";

import { isPosedMesh } from "../collision-inspection/isPosedMesh";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

/**
 * Keep a graphic on the triangles of its surface while they move.
 *
 * Whenever the root composes its world matrix, each corner under the graphic is
 * read where its mesh draws it, and each vertex of the graphic goes to its shares
 * of its triangle's corners. A print is so as exact as the triangles below it,
 * whether a skin, a shape or a rewritten buffer moves them. A normal turns as the
 * mean of the triangles around its corner turns.
 *
 * A surface that keeps its shape is read once and costs nothing after that.
 *
 * @param root The graphic's root, a later child of what holds the surface, so
 *   its meshes and bones are placed before it.
 * @param cells The triangles that carry the graphic.
 * @param sheets The geometries that lie on them.
 */
export function followSurfaceGraphic(
  root: THREE.Object3D,
  cells: readonly ISurfaceOutlineCell[],
  sheets: readonly ISurfaceGraphicSheet[],
): void {
  /** The corners of one triangle, each shared by the triangles that use it. */
  interface ITriangle {
    readonly cell: ISurfaceOutlineCell;
    readonly points: readonly THREE.Vector3[];
    readonly places: readonly IPlace[];
    readonly normals: readonly THREE.Vector3[];
  }
  interface IPlace {
    /** The sum of the normals around the place at rest, by their areas. */
    readonly rest: THREE.Vector3;
    readonly now: THREE.Vector3;
    readonly turn: THREE.Quaternion;
  }
  const meshes: Map<THREE.Mesh, Map<number, THREE.Vector3>> = new Map();
  const places: Map<string, IPlace> = new Map();
  const triangles: Map<ISurfaceOutlineCell, ITriangle> = new Map();
  const used: ReadonlySet<ISurfaceOutlineCell> = new Set(
    sheets.flatMap(({ anchors }: ISurfaceGraphicSheet): ISurfaceOutlineCell[] =>
      anchors.map(({ cell }): ISurfaceOutlineCell => cell)),
  );
  for (const cell of cells) {
    const { relief } = cell;
    if (relief?.body === undefined || !used.has(cell)) continue;
    const { body, heights, normals } = relief;
    const vertices: Map<number, THREE.Vector3> = meshes.get(body.mesh) ?? new Map();
    meshes.set(body.mesh, vertices);
    const around: IPlace[] = body.places.map((key: string): IPlace => {
      const place: IPlace = places.get(key) ?? {
        rest: new THREE.Vector3(),
        now: new THREE.Vector3(),
        turn: new THREE.Quaternion(),
      };
      places.set(key, place);
      return place;
    });
    const flat: THREE.Vector3 = spanOf(
      [cell.a, cell.b, cell.c].map((corner: THREE.Vector2, k: number): THREE.Vector3 =>
        new THREE.Vector3(corner.x, heights[k]!, corner.y)),
    );
    for (const { rest } of around) rest.add(flat);
    triangles.set(cell, {
      cell,
      points: body.vertices.map((vertex: number): THREE.Vector3 => {
        const point: THREE.Vector3 = vertices.get(vertex) ?? new THREE.Vector3();
        vertices.set(vertex, point);
        return point;
      }),
      places: around,
      normals: normals.map((normal: THREE.Vector3): THREE.Vector3 => normal.clone()),
    });
  }
  if (triangles.size === 0) return;
  for (const { rest } of places.values()) rest.normalize();

  const versions: Map<THREE.Mesh, number> = new Map(
    [...meshes.keys()].map((mesh: THREE.Mesh): [THREE.Mesh, number] => [mesh, versionOf(mesh)]),
  );
  const reading: THREE.Matrix4 = new THREE.Matrix4();
  const place: THREE.Matrix4 = new THREE.Matrix4();
  const point: THREE.Vector3 = new THREE.Vector3();
  const normal: THREE.Vector3 = new THREE.Vector3();

  function follow(): void {
    let moved: boolean = false;
    for (const [mesh, version] of versions) {
      const now: number = versionOf(mesh);
      if (now === version && !isPosedMesh(mesh)) continue;
      versions.set(mesh, now);
      moved = true;
    }
    if (!moved || root.matrixWorld.determinant() === 0) return;
    reading.copy(root.matrixWorld).invert();
    for (const [mesh, vertices] of meshes) {
      place.multiplyMatrices(reading, mesh.matrixWorld);
      for (const [vertex, target] of vertices)
        mesh.getVertexPosition(vertex, target).applyMatrix4(place);
    }
    for (const { now } of places.values()) now.set(0, 0, 0);
    for (const { points, places: around } of triangles.values()) {
      const flat: THREE.Vector3 = spanOf(points);
      for (const { now } of around) now.add(flat);
    }
    for (const { rest, now, turn } of places.values())
      if (now.lengthSq() > 0) turn.setFromUnitVectors(rest, now.normalize());
    for (const { cell, places: around, normals } of triangles.values())
      normals.forEach((target: THREE.Vector3, k: number): void => {
        target.copy(cell.relief!.normals[k]!).applyQuaternion(around[k]!.turn);
      });
    for (const { geometry, anchors } of sheets) {
      const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
      const shade: THREE.BufferAttribute | undefined =
        geometry.getAttribute("normal") as THREE.BufferAttribute | undefined;
      anchors.forEach(({ cell, shares }, vertex: number): void => {
        const triangle: ITriangle | undefined = triangles.get(cell);
        if (triangle === undefined) return;
        point.set(0, 0, 0);
        normal.set(0, 0, 0);
        shares.forEach((share: number, k: number): void => {
          point.addScaledVector(triangle.points[k]!, share);
          normal.addScaledVector(triangle.normals[k]!, share);
        });
        position.setXYZ(vertex, point.x, point.y, point.z);
        normal.normalize();
        shade?.setXYZ(vertex, normal.x, normal.y, normal.z);
      });
      position.needsUpdate = true;
      if (shade !== undefined) shade.needsUpdate = true;
      geometry.boundingBox = null;
      geometry.computeBoundingSphere();
    }
  }

  const compose: THREE.Object3D["updateMatrixWorld"] = root.updateMatrixWorld;
  root.updateMatrixWorld = (force?: boolean): void => {
    compose.call(root, force);
    follow();
  };
}

/** How often the rest vertices of a mesh were rewritten. */
function versionOf({ geometry }: THREE.Mesh): number {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  return "data" in position ? position.data.version : position.version;
}

/** Twice the area of a triangle along its normal. */
function spanOf([a, b, c]: readonly THREE.Vector3[]): THREE.Vector3 {
  return new THREE.Vector3()
    .subVectors(b!, a!)
    .cross(new THREE.Vector3().subVectors(c!, a!));
}
