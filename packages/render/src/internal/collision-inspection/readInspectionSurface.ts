import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import * as THREE from "three";

import { STOCK_ATTRIBUTE_X } from "../camera-inspection/STOCK_ATTRIBUTE_X";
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
  const directIndex: ArrayLike<number> | null =
    index !== null &&
    index.getX === STOCK_ATTRIBUTE_X &&
    Object.getOwnPropertyDescriptor(index, "array")?.get === undefined
      ? index.array
      : null;
  const count: number = object.geometry.getAttribute("position").count;
  const positions: number[] = [];
  const vertices: number[] = new Array<number>(corners);
  const materials: THREE.Material[] = new Array<THREE.Material>(corners / 3);
  const append: (vertex: number) => void = prepareAppendVertex(
    object,
    point,
    count,
    corners,
    positions,
    world,
  );
  let vAt: number = 0;
  let mAt: number = 0;
  for (let r: number = 0; r < ranges.length; ++r) {
    const range = ranges[r]!;
    const material: THREE.Material = range.material;
    if (index === null) {
      for (let i: number = range.start; i + 2 < range.end; i += 3) {
        append(i);
        vertices[vAt++] = i;
        append(i + 1);
        vertices[vAt++] = i + 1;
        append(i + 2);
        vertices[vAt++] = i + 2;
        materials[mAt++] = material;
      }
    } else if (directIndex !== null) {
      for (let i: number = range.start; i + 2 < range.end; i += 3) {
        const v0: number = directIndex[i]!;
        const v1: number = directIndex[i + 1]!;
        const v2: number = directIndex[i + 2]!;
        append(v0);
        vertices[vAt++] = v0;
        append(v1);
        vertices[vAt++] = v1;
        append(v2);
        vertices[vAt++] = v2;
        materials[mAt++] = material;
      }
    } else {
      for (let i: number = range.start; i + 2 < range.end; i += 3) {
        const v0: number = index.getX(i);
        const v1: number = index.getX(i + 1);
        const v2: number = index.getX(i + 2);
        append(v0);
        vertices[vAt++] = v0;
        append(v1);
        vertices[vAt++] = v1;
        append(v2);
        vertices[vAt++] = v2;
        materials[mAt++] = material;
      }
    }
  }
  if (mAt === 0) return null;
  if (vAt !== vertices.length) vertices.length = vAt;
  if (mAt !== materials.length) materials.length = mAt;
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
