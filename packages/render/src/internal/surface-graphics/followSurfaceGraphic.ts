import * as THREE from "three";

import { isPosedMesh } from "../collision-inspection/isPosedMesh";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

/**
 * Keep a graphic on the triangles of its surface while they move.
 *
 * Whenever the root composes its world matrix, each corner under a CPU-followed
 * graphic is read where its mesh draws it, and each vertex of the graphic goes
 * to its shares of its triangle's corners. A GPU-skinned graphic whose carrier
 * also has live morph targets updates only its rest-space morphed positions
 * when morph weights change, letting the GPU skinning program pose the bones.
 *
 * A surface that keeps its shape is read once and costs nothing after that. A
 * posed one is read each time, and its graphic is written only where a corner
 * moved. A sheet that is hidden is written when it shows next.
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
  const cpuSheets: readonly ISurfaceGraphicSheet[] = sheets.filter(
    (sheet: ISurfaceGraphicSheet): boolean => sheet.carrier === undefined,
  );
  const morphedSkinnedSheets: readonly ISurfaceGraphicSheet[] = sheets.filter(
    (sheet: ISurfaceGraphicSheet): boolean => sheet.carrier !== undefined,
  );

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
    cpuSheets.flatMap(
      ({ anchors }: ISurfaceGraphicSheet): ISurfaceOutlineCell[] =>
        anchors.map(({ cell }): ISurfaceOutlineCell => cell),
    ),
  );
  for (const cell of cells) {
    const { relief } = cell;
    if (relief?.body === undefined || !used.has(cell)) continue;
    const { body, heights, normals } = relief;
    const vertices: Map<number, THREE.Vector3> =
      meshes.get(body.mesh) ?? new Map();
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
      [cell.a, cell.b, cell.c].map(
        (corner: THREE.Vector2, k: number): THREE.Vector3 =>
          new THREE.Vector3(corner.x, heights[k]!, corner.y),
      ),
    );
    for (const { rest } of around) rest.add(flat);
    triangles.set(cell, {
      cell,
      points: body.vertices.map((vertex: number): THREE.Vector3 => {
        const point: THREE.Vector3 =
          vertices.get(vertex) ?? new THREE.Vector3();
        vertices.set(vertex, point);
        return point;
      }),
      places: around,
      normals: normals.map((normal: THREE.Vector3): THREE.Vector3 =>
        normal.clone(),
      ),
    });
  }
  if (triangles.size === 0 && morphedSkinnedSheets.length === 0) return;
  for (const { rest } of places.values()) rest.normalize();

  const versions: Map<THREE.Mesh, number> = new Map(
    [...meshes.keys()].map((mesh: THREE.Mesh): [THREE.Mesh, number] => [
      mesh,
      versionOf(mesh),
    ]),
  );
  const morphTrackers: Map<
    THREE.SkinnedMesh,
    { weights: number[]; vertices: Map<number, THREE.Vector3>; revision: number }
  > = new Map();
  for (const sheet of morphedSkinnedSheets) {
    const carrier: THREE.SkinnedMesh = sheet.carrier!;
    let tracker = morphTrackers.get(carrier);
    if (tracker === undefined) {
      tracker = {
        weights: [...(carrier.morphTargetInfluences ?? [])],
        vertices: new Map(),
        revision: 0,
      };
      morphTrackers.set(carrier, tracker);
    }
    for (const { cell } of sheet.anchors)
      for (const vertex of cell.relief?.body?.vertices ?? [])
        if (!tracker.vertices.has(vertex))
          tracker.vertices.set(vertex, new THREE.Vector3());
  }

  const reading: THREE.Matrix4 = new THREE.Matrix4();
  const place: THREE.Matrix4 = new THREE.Matrix4();
  const point: THREE.Vector3 = new THREE.Vector3();
  const normal: THREE.Vector3 = new THREE.Vector3();

  // Which movement of the surface each sheet was last written at.
  let revision: number = 0;
  const written: Map<ISurfaceGraphicSheet, number> = new Map(
    sheets.map(
      (sheet: ISurfaceGraphicSheet): [ISurfaceGraphicSheet, number] => [
        sheet,
        0,
      ],
    ),
  );
  function isDue(sheet: ISurfaceGraphicSheet, now: number): boolean {
    if (written.get(sheet) === now || sheet.key?.visible === false)
      return false;
    written.set(sheet, now);
    return true;
  }

  /** Read the corners again, and tell whether any of them moved. */
  function hasMoved(): boolean {
    let read: boolean = false;
    for (const [mesh, version] of versions) {
      const now: number = versionOf(mesh);
      if (now === version && !isPosedMesh(mesh)) continue;
      versions.set(mesh, now);
      read = true;
    }
    if (!read) return false;
    let moved: boolean = false;
    reading.copy(root.matrixWorld).invert();
    for (const [mesh, vertices] of meshes) {
      place.multiplyMatrices(reading, mesh.matrixWorld);
      for (const [vertex, target] of vertices) {
        mesh.getVertexPosition(vertex, point).applyMatrix4(place);
        if (point.equals(target)) continue;
        target.copy(point);
        moved = true;
      }
    }
    return moved;
  }

  function followCpu(): void {
    if (triangles.size === 0 || root.matrixWorld.determinant() === 0) return;
    if (hasMoved()) {
      ++revision;
      turnNormals();
    }
    for (const sheet of cpuSheets)
      if (isDue(sheet, revision)) writeSheet(sheet);
  }

  /** Turn the normals of the triangles with the places that their corners share. */
  function turnNormals(): void {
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
  }

  /** Lay a sheet on the triangles as they stand now. */
  function writeSheet({ geometry, anchors }: ISurfaceGraphicSheet): void {
    const position: THREE.BufferAttribute = geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const shade: THREE.BufferAttribute | undefined = geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute | undefined;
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

  function followMorphedSkins(): void {
    if (morphedSkinnedSheets.length === 0) return;
    for (const [carrier, tracker] of morphTrackers) {
      const now: readonly number[] = carrier.morphTargetInfluences ?? [];
      if (
        now.length === tracker.weights.length &&
        now.every((value: number, i: number): boolean => value === tracker.weights[i])
      )
        continue;
      tracker.weights = [...now];
      ++tracker.revision;
      const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
        carrier.geometry,
      );
      for (const [vertex, target] of tracker.vertices) {
        THREE.Mesh.prototype.getVertexPosition.call(carrier, vertex, target);
        if (layout !== undefined)
          for (
            let entry: number = layout.posOffsets[vertex]!;
            entry < layout.posOffsets[vertex + 1]!;
            ++entry
          ) {
            const weight: number = now[layout.posEntries[4 * entry + 3]!] ?? 0;
            if (weight === 0) continue;
            target.x += layout.posEntries[4 * entry]! * weight;
            target.y += layout.posEntries[4 * entry + 1]! * weight;
            target.z += layout.posEntries[4 * entry + 2]! * weight;
          }
      }
    }
    for (const sheet of morphedSkinnedSheets) {
      const { geometry, anchors, carrier, overlay }: ISurfaceGraphicSheet = sheet;
      const tracker = morphTrackers.get(carrier!)!;
      if (!isDue(sheet, tracker.revision)) continue;
      const vertices: Map<number, THREE.Vector3> = tracker.vertices;
      const position: THREE.BufferAttribute = geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      anchors.forEach(({ cell, shares }, vertex: number): void => {
        const corners: readonly [number, number, number] | undefined =
          cell.relief?.body?.vertices;
        if (corners === undefined) return;
        point.set(0, 0, 0);
        for (let k: number = 0; k < 3; ++k)
          point.addScaledVector(vertices.get(corners[k]!)!, shares[k]!);
        position.setXYZ(vertex, point.x, point.y, point.z);
      });
      position.needsUpdate = true;
      geometry.boundingBox = null;
      geometry.computeBoundingSphere();
      if (overlay !== undefined && isAutoMovieSkinnedMesh(overlay))
        overlay.invalidatePose();
    }
  }

  const compose: THREE.Object3D["updateMatrixWorld"] = root.updateMatrixWorld;
  root.updateMatrixWorld = (force?: boolean): void => {
    compose.call(root, force);
    followCpu();
    followMorphedSkins();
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
