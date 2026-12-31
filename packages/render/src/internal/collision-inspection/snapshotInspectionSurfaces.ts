import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import { readDrawnRanges } from "../camera-inspection/readDrawnRanges";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { matchesStockDisplayShader } from "../displayed-geometry/matchesStockDisplayShader";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IInspectionSurface } from "./IInspectionSurface";
import type { ISnapshotInspectionSurfacesChosen } from "./ISnapshotInspectionSurfacesChosen";
import type { ISnapshotInspectionSurfacesProps } from "./ISnapshotInspectionSurfacesProps";
import type { InspectionSurfacesResult } from "./InspectionSurfacesResult";
import { collisionMeshBox } from "./collisionMeshBox";
import { displacementReach } from "./displacementReach";
import { drawsOpaque } from "./drawsOpaque";
import { readInspectionSurface } from "./readInspectionSurface";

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
 * Except for managed rigid copies consumed directly by a frame pick,
 * instanced and batched meshes whose copies the vertex reader does not place,
 * and meshes with a material that displaces vertices on the GPU cannot be
 * reproduced on the CPU. When `admit` accepts their box, for a displaced mesh
 * the box grown by the displacement's largest reach and for leaves turning in
 * the wind the box their preparation grew by their reach, their paths are listed in
 * `skipped` instead of read. An unknown vertex shader has no CPU bound, so its
 * path is always reported. So is that of a skin whose pose does not decide its
 * picture.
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
    query,
  }: ISnapshotInspectionSurfacesProps = props;
  scene.updateMatrixWorld();
  updateWorldPlacement(camera);

  // 1. Choose the meshes and count their drawn triangles before reading any.
  const chosen: ISnapshotInspectionSurfacesChosen[] = [];
  const skipped: string[] = [];
  const skippedBoxes: (THREE.Box3 | null)[] = [];
  function skip(path: string, box: THREE.Box3 | null): void {
    skipped.push(path);
    skippedBoxes.push(box === null ? null : box.clone());
  }
  const world: THREE.Box3 = new THREE.Box3();
  let triangles: number = 0;
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      !isMesh(object) ||
      !object.layers.test(camera.layers) ||
      object.geometry.getAttribute("position") === undefined
    )
      return;
    const path: string = readRenderInspectionPath({
      root: scene,
      object,
    });
    // Camera witnesses report unsupported meshes before opacity filtering.
    const drawn: IDrawnMaterialRange[] = readDrawnRanges(object);
    const ranges: IDrawnMaterialRange[] = drawn.filter(
      (range: IDrawnMaterialRange): boolean =>
        range.end - range.start >= 3 && (!opaqueOnly || drawsOpaque(range.material)),
    );
    const coverage: IDrawnMaterialRange[] = admit === undefined ? ranges : drawn;
    if (coverage.length === 0) return;
    // No reader follows such a deformation, but the bounds hold every vertex.
    if (
      readVertexDeformations(object).some(
        (deformation: IVertexDeformation): boolean => deformation.bounded,
      )
    ) {
      if (admit !== undefined) {
        const local: THREE.Box3 | null = collisionMeshBox(object);
        if (local === null || local.isEmpty()) return;
        if (!admit(world.copy(local).applyMatrix4(object.matrixWorld))) return;
      }
      skip(path, admit === undefined ? null : world);
      return;
    }
    // A vertex program can move a mesh into the ray from outside its CPU box.
    if (coverage.some((range: IDrawnMaterialRange): boolean =>
      !matchesStockDisplayShader(object, range.material, "ray"),
    )) {
      skip(path, null);
      return;
    }
    // A displacement map moves each vertex along its normal by at most its
    // reach, so the drawn surface stays inside the box grown by it.
    const displaced: IDrawnMaterialRange[] = coverage.filter(
      (range: IDrawnMaterialRange): boolean =>
        hasMaterialDisplacement(range.material),
    );
    // Only the unbudgeted point picker can stream managed copies directly.
    // All other queries keep the original admission and budget semantics.
    if (
      query.type === "pick" && displaced.length === 0 && isInstancedMesh(object)
    ) {
      const state: ReturnType<typeof query.consume> = query.consume(object, ranges);
      if (state === "visited") return;
      if (state === "stale") {
        skip(path, null);
        return;
      }
    }
    if (admit !== undefined) {
      const local: THREE.Box3 | null = collisionMeshBox(object);
      if (local === null || local.isEmpty()) return;
      let reach: number = 0;
      for (const range of displaced)
        reach = Math.max(reach, displacementReach(range.material));
      world.copy(local).expandByScalar(reach).applyMatrix4(object.matrixWorld);
      if (!admit(world)) return;
    }
    if (
      displaced.length !== 0 ||
      isInstancedMesh(object) ||
      isBatchedMesh(object)
    ) {
      skip(path, admit === undefined ? null : world);
      return;
    }
    let corners: number = 0;
    for (const range of ranges) {
      const complete: number = Math.floor((range.end - range.start) / 3);
      corners += complete * 3;
      triangles += complete;
    }
    if (corners !== 0) chosen.push({ object, path, ranges, corners });
  });
  if (query.type === "budget" && triangles > query.triangleBudget)
    return {
      success: false,
      reason: `Reading the posed surfaces needs more than ${query.triangleBudget} triangles.`,
    };
  if (
    props.skipIfAll !== undefined &&
    chosen.every((entry): boolean => props.skipIfAll!.has(entry.object))
  )
    return { success: true, value: { surfaces: [], skipped, skippedBoxes, triangles } };

  // 2. Read each chosen mesh's posed world triangles and index them.
  const surfaces: IInspectionSurface[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const entry of chosen) {
    const { object } = entry;
    // The frame box check refreshes the palette. A world query omits that
    // check, so compare live joint matrices once after budget admission.
    if (admit === undefined && isAutoMovieSkinnedMesh(object))
      object.computeBoundingBox();
    // No box holds a vertex that the rounding of the shader leaves open, so nothing rules the skin out.
    if (isAutoMovieSkinnedMesh(object) && !object.decides("picture")) {
      skip(entry.path, null);
      continue;
    }
    const surface: IInspectionSurface | null = readInspectionSurface(
      scene,
      entry,
      point,
      query.type === "pick",
    );
    if (surface !== null) surfaces.push(surface);
  }
  return { success: true, value: { surfaces, skipped, skippedBoxes, triangles } };
}
