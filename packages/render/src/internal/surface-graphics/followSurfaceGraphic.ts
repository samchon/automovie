import * as THREE from "three";

import { isPosedMesh } from "../collision-inspection/isPosedMesh";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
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
 * posed one is read each time, and its graphic is written only on the triangles
 * that the moved corners reach. A sheet that is hidden is written when it shows
 * next.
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
    /** The movement of the surface that last reached this triangle. */
    changed: number;
  }
  interface IPlace {
    /** The sum of the normals around the place at rest, by their areas. */
    readonly rest: THREE.Vector3;
    readonly now: THREE.Vector3;
    readonly turn: THREE.Quaternion;
    /** The triangles that meet here, once for each corner they have here. */
    readonly around: ITriangle[];
  }
  const meshes: Map<THREE.Mesh, Map<number, THREE.Vector3>> = new Map();
  const places: Map<string, IPlace> = new Map();
  const triangles: Map<ISurfaceOutlineCell, ITriangle> = new Map();
  /** The triangles that have each read corner. */
  const owners: Map<THREE.Vector3, ITriangle[]> = new Map();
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
        around: [],
      };
      places.set(key, place);
      return place;
    });
    const corners: THREE.Vector2[] = [cell.a, cell.b, cell.c];
    const points: THREE.Vector3[] = body.vertices.map(
      (vertex: number, k: number): THREE.Vector3 => {
        const saved: THREE.Vector3 | undefined = vertices.get(vertex);
        if (saved !== undefined) return saved;
        const corner: THREE.Vector2 = corners[k]!;
        const point: THREE.Vector3 = new THREE.Vector3(corner.x, heights[k]!, corner.y);
        vertices.set(vertex, point);
        return point;
      },
    );
    const flat: THREE.Vector3 = spanOf(points);
    for (const { rest } of around) rest.add(flat);
    const triangle: ITriangle = {
      cell,
      points,
      places: around,
      normals: normals.map((normal: THREE.Vector3): THREE.Vector3 =>
        normal.clone(),
      ),
      changed: 0,
    };
    triangles.set(cell, triangle);
    for (const place of around) place.around.push(triangle);
    for (const point of points) {
      const known: ITriangle[] | undefined = owners.get(point);
      if (known === undefined) owners.set(point, [triangle]);
      else known.push(triangle);
    }
  }
  if (triangles.size === 0 && morphedSkinnedSheets.length === 0) return;
  for (const { rest } of places.values()) rest.normalize();

  interface IMeshPoseState {
    initialized: boolean;
    position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    version: number;
    readonly relative: Float64Array;
    morphWeights: Float64Array;
    boneTextureVersion: number;
    boneMatrices: Float32Array;
    readonly bindMatrix: Float64Array;
  }
  const reading: THREE.Matrix4 = root.matrixWorld.clone().invert();
  const place: THREE.Matrix4 = new THREE.Matrix4();
  const meshStates: Map<THREE.Mesh, IMeshPoseState> = new Map();
  for (const mesh of meshes.keys()) {
    const position = mesh.geometry.getAttribute("position");
    // The clipped sheet already contains these rest corners in the root frame.
    meshStates.set(mesh, {
      initialized: !isPosedMesh(mesh),
      position,
      version: versionOf(position),
      relative: Float64Array.from(place.multiplyMatrices(reading, mesh.matrixWorld).elements),
      morphWeights: new Float64Array(0),
      boneTextureVersion: -1,
      boneMatrices: new Float32Array(0),
      bindMatrix: new Float64Array(16),
    });
  }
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

  /** Read the corners again, and give those that moved. */
  function readMoved(): THREE.Vector3[] {
    const moved: THREE.Vector3[] = [];
    let inverted: boolean = false;
    for (const [mesh, vertices] of meshes) {
      const state: IMeshPoseState = meshStates.get(mesh)!;
      const position = mesh.geometry.getAttribute("position");
      const nowVersion: number = versionOf(position);
      if (!inverted) {
        reading.copy(root.matrixWorld).invert();
        inverted = true;
      }
      place.multiplyMatrices(reading, mesh.matrixWorld);
      if (
        state.initialized &&
        position === state.position &&
        nowVersion === state.version &&
        sameMatrix(state.relative, place.elements) &&
        sameMorphs(state, mesh) &&
        sameSkin(state, mesh)
      )
        continue;
      state.initialized = true;
      state.position = position;
      state.version = nowVersion;
      for (let i: number = 0; i < 16; ++i) state.relative[i] = place.elements[i]!;
      snapshotMorphs(state, mesh);
      snapshotSkin(state, mesh);
      for (const [vertex, target] of vertices) {
        mesh.getVertexPosition(vertex, point).applyMatrix4(place);
        if (point.equals(target)) continue;
        target.copy(point);
        moved.push(target);
      }
    }
    return moved;
  }

  function followCpu(): void {
    if (triangles.size === 0 || root.matrixWorld.determinant() === 0) return;
    if (cpuSheets.every((sheet: ISurfaceGraphicSheet): boolean => sheet.key?.visible === false))
      return;
    const moved: THREE.Vector3[] = readMoved();
    if (moved.length !== 0) turnNormals(moved, ++revision);
    for (const sheet of cpuSheets) {
      const since: number = written.get(sheet)!;
      if (isDue(sheet, revision)) writeSheet(sheet, since);
    }
  }

  const spanEdgeAB: THREE.Vector3 = new THREE.Vector3();
  const spanEdgeAC: THREE.Vector3 = new THREE.Vector3();
  const spanOut: THREE.Vector3 = new THREE.Vector3();

  /**
   * Turn the normals that the moved corners reach: those of the triangles at a
   * place where a triangle with a moved corner lies.
   */
  function turnNormals(moved: readonly THREE.Vector3[], now: number): void {
    const reached: Set<IPlace> = new Set();
    for (const corner of moved)
      for (const { places: around } of owners.get(corner)!)
        for (const place of around) reached.add(place);
    const turned: Set<ITriangle> = new Set();
    for (const { rest, now: sum, turn, around } of reached) {
      sum.set(0, 0, 0);
      for (const triangle of around) {
        const { points } = triangle;
        spanEdgeAB.subVectors(points[1]!, points[0]!);
        spanEdgeAC.subVectors(points[2]!, points[0]!);
        sum.add(spanOut.crossVectors(spanEdgeAB, spanEdgeAC));
        turned.add(triangle);
      }
      if (sum.lengthSq() > 0) turn.setFromUnitVectors(rest, sum.normalize());
    }
    for (const triangle of turned) {
      const { cell, places: around, normals } = triangle;
      triangle.changed = now;
      normals.forEach((target: THREE.Vector3, k: number): void => {
        target.copy(cell.relief!.normals[k]!).applyQuaternion(around[k]!.turn);
      });
    }
  }

  /** Lay a sheet anew on the triangles that changed since it was last written. */
  function writeSheet(
    { geometry, anchors }: ISurfaceGraphicSheet,
    since: number,
  ): void {
    const position: THREE.BufferAttribute = geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const shade: THREE.BufferAttribute | undefined = geometry.getAttribute(
      "normal",
    ) as THREE.BufferAttribute | undefined;
    let wrote: boolean = false;
    anchors.forEach(({ cell, shares }, vertex: number): void => {
      const triangle: ITriangle | undefined = triangles.get(cell);
      if (triangle === undefined || triangle.changed <= since) return;
      wrote = true;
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
    if (!wrote) return;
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
function versionOf(
  position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): number {
  return "data" in position ? position.data.version : position.version;
}

/** Twice the area of a triangle along its normal, at rest. */
function spanOf([a, b, c]: readonly THREE.Vector3[]): THREE.Vector3 {
  return new THREE.Vector3()
    .subVectors(b!, a!)
    .cross(new THREE.Vector3().subVectors(c!, a!));
}

function sameMatrix(saved: Float64Array, elements: readonly number[]): boolean {
  for (let i: number = 0; i < 16; ++i)
    if (!Object.is(saved[i], elements[i])) return false;
  return true;
}

function sameMorphs(
  state: { morphWeights: Float64Array },
  mesh: THREE.Mesh,
): boolean {
  const influences: readonly number[] | undefined = mesh.morphTargetInfluences;
  const count: number = influences?.length ?? 0;
  if (state.morphWeights.length !== count) return false;
  for (let i: number = 0; i < count; ++i)
    if (!Object.is(state.morphWeights[i], influences![i])) return false;
  return true;
}

function snapshotMorphs(
  state: { morphWeights: Float64Array },
  mesh: THREE.Mesh,
): void {
  const influences: readonly number[] | undefined = mesh.morphTargetInfluences;
  const count: number = influences?.length ?? 0;
  if (state.morphWeights.length !== count)
    state.morphWeights = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) state.morphWeights[i] = influences![i]!;
}

function sameSkin(
  state: {
    boneTextureVersion: number;
    boneMatrices: Float32Array;
    readonly bindMatrix: Float64Array;
  },
  mesh: THREE.Mesh,
): boolean {
  if (!isSkinnedMesh(mesh)) return true;
  if (!sameMatrix(state.bindMatrix, mesh.bindMatrix.elements)) return false;
  const skeleton: THREE.Skeleton = mesh.skeleton;
  const textureVersion: number = skeleton.boneTexture?.version ?? -1;
  if (textureVersion !== -1 && state.boneTextureVersion === textureVersion)
    return true;
  const matrices: Float32Array | null = skeleton.boneMatrices;
  if (matrices === null) return state.boneMatrices.length === 0;
  if (state.boneMatrices.length !== matrices.length) return false;
  for (let i: number = 0; i < matrices.length; ++i)
    if (!Object.is(state.boneMatrices[i], matrices[i])) return false;
  return true;
}

function snapshotSkin(
  state: {
    boneTextureVersion: number;
    boneMatrices: Float32Array;
    readonly bindMatrix: Float64Array;
  },
  mesh: THREE.Mesh,
): void {
  if (!isSkinnedMesh(mesh)) return;
  for (let i: number = 0; i < 16; ++i)
    state.bindMatrix[i] = mesh.bindMatrix.elements[i]!;
  const skeleton: THREE.Skeleton = mesh.skeleton;
  state.boneTextureVersion = skeleton.boneTexture?.version ?? -1;
  const matrices: Float32Array | null = skeleton.boneMatrices;
  if (matrices === null) {
    if (state.boneMatrices.length !== 0) state.boneMatrices = new Float32Array(0);
    return;
  }
  if (state.boneMatrices.length !== matrices.length)
    state.boneMatrices = new Float32Array(matrices.length);
  state.boneMatrices.set(matrices);
}
