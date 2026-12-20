import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import * as THREE from "three";

import type { IInspectionSurface } from "./IInspectionSurface";
import type { ISnapshotInspectionSurfacesChosen } from "./ISnapshotInspectionSurfacesChosen";
import { nodeOf } from "./nodeOf";
import { prepareAppendVertex } from "./prepareAppendVertex";

/** Read one admitted surface in world metres, including its placement if instanced. */
export function readInspectionSurface(
  scene: THREE.Scene,
  { object, path, ranges, corners }: ISnapshotInspectionSurfacesChosen,
  point: THREE.Vector3,
  singleRay: boolean,
  world: THREE.Matrix4 = object.matrixWorld,
): IInspectionSurface | null {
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
    world,
  );
  for (const range of ranges) {
    for (let i: number = range.start; i + 2 < range.end; i += 3)
      for (let k: number = 0; k < 3; ++k) {
        const vertex: number = index === null ? i + k : index.getX(i + k);
        append(vertex);
        vertices.push(vertex);
        if (k === 0) materials.push(range.material);
      }
  }
  if (materials.length === 0) return null;
  return {
    object,
    path,
    node: nodeOf(scene, object),
    ranges,
    positions,
    vertices,
    materials,
    mirrored: world.determinant() < 0,
    caster: AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
      {
        positions,
        normals: null,
        uvs: null,
        indices: null,
        skin: null,
      },
      singleRay ? "linear" : "indexed",
    ),
  };
}
