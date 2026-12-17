import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { digestSurfaceTopology } from "../collision-inspection/digestSurfaceTopology";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import { visitInstancePickSurfaces } from "../diagnostic-overlays/visitInstancePickSurfaces";
import type { IRigidPartRanges } from "../formation-instancing/IRigidPartRanges";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { isMesh } from "../three-kinds/isMesh";
import type { IFlowSurface } from "./IFlowSurface";
import type { ISnapshotFlowSurfacesResult } from "./ISnapshotFlowSurfacesResult";

/**
 * Read every surface the camera draws into clip space, for forward flow.
 *
 * The posed world triangles come from `snapshotInspectionSurfaces`, the
 * reader point tracks and picks use: each vertex through the mesh's own
 * `getVertexPosition` and world matrix, and a managed batch copy through its
 * own placement under its own path. Each corner is then carried through the
 * camera's view and projection matrices in double precision. Transparent
 * surfaces are read too, because the depth pass that decides what a pixel
 * shows draws them. A surface's key is its connectivity digest with its drawn
 * index ranges, so two seconds' surfaces under one path with one key list the
 * same triangles in the same corner order.
 *
 * @returns The surfaces, and the meshes the CPU cannot reproduce, which the
 *   caller marks unreadable in the depth it draws.
 */
export function snapshotFlowSurfaces(
  scene: THREE.Scene,
  camera: THREE.Camera,
): ISnapshotFlowSurfacesResult {
  const read: IInspectionSurface[] = [];
  const bounds: Map<IRigidPartRanges, THREE.Box3 | null> = new Map();
  const snapshot: InspectionSurfacesResult = snapshotInspectionSurfaces({
    scene,
    camera,
    opaqueOnly: false,
    query: {
      type: "pick",
      consume: (
        mesh: THREE.InstancedMesh,
        ranges: readonly IDrawnMaterialRange[],
      ): ReturnType<typeof visitInstancePickSurfaces> =>
        visitInstancePickSurfaces(
          scene,
          mesh,
          ranges,
          (): boolean => true,
          (surface: IInspectionSurface): void => {
            read.push(surface);
          },
          bounds,
        ),
    },
  });
  // A query without a budget is never refused.
  if (!snapshot.success) throw new Error(snapshot.reason);
  read.push(...snapshot.value.surfaces);
  const skipped: ReadonlySet<string> = new Set(snapshot.value.skipped);

  const view: THREE.Matrix4 = camera.matrixWorldInverse;
  const projection: THREE.Matrix4 = camera.projectionMatrix;
  const v: number[] = view.elements;
  const p: number[] = projection.elements;
  const surfaces: IFlowSurface[] = read.map(
    (surface: IInspectionSurface): IFlowSurface => {
      const triangles: number = surface.materials.length;
      const corners: Float64Array = new Float64Array(triangles * 15);
      const at: number[] = surface.positions;
      for (let corner: number = 0; corner < triangles * 3; ++corner) {
        const x: number = at[corner * 3]!,
          y: number = at[corner * 3 + 1]!,
          z: number = at[corner * 3 + 2]!;
        // Column-major: element (row r, column c) is at c * 4 + r.
        const ex: number = v[0]! * x + v[4]! * y + v[8]! * z + v[12]!;
        const ey: number = v[1]! * x + v[5]! * y + v[9]! * z + v[13]!;
        const ez: number = v[2]! * x + v[6]! * y + v[10]! * z + v[14]!;
        const ew: number = v[3]! * x + v[7]! * y + v[11]! * z + v[15]!;
        const o: number = corner * 5;
        corners[o] = p[0]! * ex + p[4]! * ey + p[8]! * ez + p[12]! * ew;
        corners[o + 1] = p[1]! * ex + p[5]! * ey + p[9]! * ez + p[13]! * ew;
        corners[o + 2] = p[2]! * ex + p[6]! * ey + p[10]! * ez + p[14]! * ew;
        corners[o + 3] = p[3]! * ex + p[7]! * ey + p[11]! * ez + p[15]! * ew;
        corners[o + 4] = -ez / ew;
      }
      const windings: Int8Array = new Int8Array(triangles);
      for (const [triangle, material] of surface.materials.entries())
        windings[triangle] =
          material.side === THREE.DoubleSide
            ? 0
            : (material.side === THREE.FrontSide) !== surface.mirrored
              ? 1
              : -1;
      return {
        path: surface.path,
        key: [
          digestSurfaceTopology(surface.object.geometry),
          ...surface.ranges.map(
            ({ start, end }: IDrawnMaterialRange): string => `${start}-${end}`,
          ),
        ].join(" "),
        corners,
        windings,
      };
    },
  );

  const unreadable: THREE.Mesh[] = [];
  if (skipped.size !== 0)
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (
        isMesh(object) &&
        skipped.has(readRenderInspectionPath({ root: scene, object }))
      )
        unreadable.push(object);
    });
  return { surfaces, unreadable };
}
