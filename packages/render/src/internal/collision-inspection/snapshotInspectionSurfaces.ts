import { AutoMovieEngineGeometry } from "@automovie/engine";
import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import { readDrawnRanges } from "../camera-inspection/readDrawnRanges";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IInspectionSurface } from "./IInspectionSurface";
import type { ISnapshotInspectionSurfacesChosen } from "./ISnapshotInspectionSurfacesChosen";
import type { ISnapshotInspectionSurfacesProps } from "./ISnapshotInspectionSurfacesProps";
import type { InspectionSurfacesResult } from "./InspectionSurfacesResult";
import { collisionMeshBox } from "./collisionMeshBox";
import { displacementReach } from "./displacementReach";
import { drawsOpaque } from "./drawsOpaque";
import { nodeOf } from "./nodeOf";
import { prepareAppendVertex } from "./prepareAppendVertex";

/**
 * Snapshot the posed surfaces a camera draws, in world metres, each indexed for
 * ray queries by the engine's mesh ray caster.
 *
 * Every visible mesh on the camera's layers whose world box `admit` accepts is
 * read triangle by triangle over its drawn index ranges. Each vertex goes
 * through the mesh's own `getVertexPosition` and world matrix, so morph
 * targets and linear or dual-quaternion skinning give the posed surface the
 * frame draws; a skinned mesh's box is recomputed from its current pose first.
 * With `opaqueOnly`, triangles of transparent or transmissive materials are
 * left out, since the frame shows what lies behind them.
 *
 * Instanced and batched meshes, whose copies the vertex reader does not place,
 * and meshes with a material that displaces vertices on the GPU cannot be
 * reproduced on the CPU. When `admit` accepts their box, for a displaced mesh
 * the box grown by the displacement's largest reach, their paths are listed in
 * `skipped` instead of read.
 *
 * Returns the surfaces in traversal order, or a failure when the triangles to
 * read exceed `triangleBudget`.
 */
export function snapshotInspectionSurfaces(
  props: ISnapshotInspectionSurfacesProps,
): InspectionSurfacesResult {
  const {
    scene,
    camera,
    admit,
    opaqueOnly,
    triangleBudget,
  }: ISnapshotInspectionSurfacesProps = props;
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();

  // 1. Choose the meshes and count their drawn triangles before reading any.
  const chosen: ISnapshotInspectionSurfacesChosen[] = [];
  const skipped: string[] = [];
  const world: THREE.Box3 = new THREE.Box3();
  let triangles: number = 0;
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      !isMesh(object) ||
      !object.layers.test(camera.layers)
    )
      return;
    const path: string = readRenderInspectionPath({
      root: scene,
      object,
    });
    const ranges: IDrawnMaterialRange[] = readDrawnRanges(object);
    if (ranges.length === 0) return;
    const local: THREE.Box3 | null = collisionMeshBox(object);
    if (local === null || local.isEmpty()) return;
    // A displacement map moves each vertex along its normal by at most its
    // reach, so the drawn surface stays inside the box grown by it.
    const displaced: IDrawnMaterialRange[] = ranges.filter(
      (range: IDrawnMaterialRange): boolean =>
        hasMaterialDisplacement(range.material),
    );
    world
      .copy(local)
      .expandByScalar(
        Math.max(
          0,
          ...displaced.map((range: IDrawnMaterialRange): number =>
            displacementReach(range.material),
          ),
        ),
      )
      .applyMatrix4(object.matrixWorld);
    if (!admit(world)) return;
    if (
      displaced.length !== 0 ||
      isInstancedMesh(object) ||
      isBatchedMesh(object)
    ) {
      skipped.push(path);
      return;
    }
    let corners: number = 0;
    for (const range of ranges) {
      const complete: number = Math.floor((range.end - range.start) / 3);
      corners += complete * 3;
      if (!opaqueOnly || drawsOpaque(range.material)) triangles += complete;
    }
    chosen.push({ object, path, ranges, corners });
  });
  if (triangles > triangleBudget)
    return {
      success: false,
      reason: `Reading the posed surfaces needs more than ${triangleBudget} triangles.`,
    };

  // 2. Read each chosen mesh's posed world triangles and index them.
  const surfaces: IInspectionSurface[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const { object, path, ranges, corners } of chosen) {
    const index: THREE.BufferAttribute | null = object.geometry.index;
    const count: number = object.geometry.getAttribute("position").count;
    const positions: number[] = [];
    const vertices: number[] = [];
    const materials: THREE.Material[] = [];
    const append: (vertex: number) => void = prepareAppendVertex(
      object,
      point,
      count,
      corners,
      positions,
    );
    for (const range of ranges) {
      if (opaqueOnly && !drawsOpaque(range.material)) continue;
      for (let i: number = range.start; i + 2 < range.end; i += 3)
        for (let k: number = 0; k < 3; ++k) {
          const vertex: number = index === null ? i + k : index.getX(i + k);
          append(vertex);
          vertices.push(vertex);
          if (k === 0) materials.push(range.material);
        }
    }
    if (materials.length === 0) continue;
    surfaces.push({
      object,
      path,
      node: nodeOf(scene, object),
      positions,
      vertices,
      materials,
      mirrored: object.matrixWorld.determinant() < 0,
      caster: AutoMovieEngineGeometry.createMeshRayCaster({
        positions,
        normals: null,
        uvs: null,
        indices: null,
        skin: null,
      }),
    });
  }
  return { success: true, value: { surfaces, skipped, triangles } };
}
