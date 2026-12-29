import {
  Box3,
  Frustum,
  Matrix4,
  type BufferGeometry,
  type Camera,
  type Object3D,
  type Scene,
} from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSprite } from "../three-kinds/isSprite";
import type { ICameraRayCandidate } from "./ICameraRayCandidate";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { ICameraThreeRuntime } from "./ICameraThreeRuntime";
import type { ICameraWorldBoxEntry } from "./ICameraWorldBoxEntry";
import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";
import { hasStockCameraBounds } from "./hasStockCameraBounds";
import { keepsVertices } from "./keepsVertices";
import { projectedRectangle } from "./projectedRectangle";
import { readDrawnRanges } from "./readDrawnRanges";
import { supportsRay } from "./supportsRay";

/**
 * Share culling and visibility facts across one settled camera sample.
 *
 * Framing uses only the projection and frustum. Traverse potential blockers
 * on the first ray request and invert the projection only for a ray that
 * survives the triangle budget. An object is judged once, alone or in the
 * traversal. Finish all reads before moving the scene.
 *
 * Three's own frustum culling discards geometry before ray or triangle
 * accounting. A drawable with opaque stock raycasting supplies exact hits.
 * A stock vertex path with an unsupported material supplies a world box,
 * which can prove it does not obscure an individual ray. Other uncovered
 * drawables remain possible intervening surfaces.
 *
 * @param worldBoxes Optional caller-owned per-shot store reusing a mesh's world
 *   bounding box while its geometry, local box and world matrix stay equal.
 */
export function prepareCameraRayScene(
  scene: Scene,
  camera: Camera,
  runtimes: readonly ICameraThreeRuntime[],
  worldBoxes?: Map<Object3D, ICameraWorldBoxEntry>,
): ICameraRayScene {
  const projection: Matrix4 = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const frustum: Frustum = new Frustum().setFromProjectionMatrix(
    projection,
    camera.coordinateSystem,
    camera.reversedDepth,
  );
  const candidates: ICameraRayCandidate[] = [];
  let inverse: Matrix4 | undefined;
  let visited: boolean = false;
  const judged: Map<Object3D, ICameraRayCandidate | undefined> = new Map();
  function judge(object: Object3D): ICameraRayCandidate | undefined {
    if (judged.has(object)) return judged.get(object);
    const candidate: ICameraRayCandidate | undefined = consider(object);
    judged.set(object, candidate);
    return candidate;
  }
  function worldBoxOf(
    object: Object3D,
    geometry: BufferGeometry,
    local: Box3,
  ): Box3 {
    if (worldBoxes === undefined)
      return local.clone().applyMatrix4(object.matrixWorld);
    const elements: readonly number[] = object.matrixWorld.elements;
    const minX: number = local.min.x;
    const minY: number = local.min.y;
    const minZ: number = local.min.z;
    const maxX: number = local.max.x;
    const maxY: number = local.max.y;
    const maxZ: number = local.max.z;
    const cached: ICameraWorldBoxEntry | undefined = worldBoxes.get(object);
    if (
      cached !== undefined &&
      cached.geometry === geometry &&
      Object.is(cached.localMinX, minX) &&
      Object.is(cached.localMinY, minY) &&
      Object.is(cached.localMinZ, minZ) &&
      Object.is(cached.localMaxX, maxX) &&
      Object.is(cached.localMaxY, maxY) &&
      Object.is(cached.localMaxZ, maxZ) &&
      sameMatrix(cached.matrix, elements)
    )
      return cached.bounds;
    const bounds: Box3 = local.clone().applyMatrix4(object.matrixWorld);
    if (cached !== undefined) {
      cached.geometry = geometry;
      cached.localMinX = minX;
      cached.localMinY = minY;
      cached.localMinZ = minZ;
      cached.localMaxX = maxX;
      cached.localMaxY = maxY;
      cached.localMaxZ = maxZ;
      for (let i: number = 0; i < 16; ++i) cached.matrix[i] = elements[i]!;
      cached.bounds = bounds;
    } else {
      const matrix: Float64Array = new Float64Array(16);
      for (let i: number = 0; i < 16; ++i) matrix[i] = elements[i]!;
      worldBoxes.set(object, {
        geometry,
        localMinX: minX,
        localMinY: minY,
        localMinZ: minZ,
        localMaxX: maxX,
        localMaxY: maxY,
        localMaxZ: maxZ,
        matrix,
        bounds,
      });
    }
    return bounds;
  }
  function consider(object: Object3D): ICameraRayCandidate | undefined {
    if (!object.layers.test(camera.layers)) return undefined;
    if (isSprite(object))
      return !object.frustumCulled || frustum.intersectsSprite(object)
        ? { object, triangles: 0 }
        : undefined;
    if (!isMesh(object))
      return (isLine(object) || isPoints(object)) &&
          (!object.frustumCulled || frustum.intersectsObject(object))
        ? { object, triangles: 0 }
        : undefined;
    const raycast: boolean = supportsRay(object, runtimes);
    const stockBounds: boolean = runtimes.some(
      ({ Mesh }: ICameraThreeRuntime): boolean => object.constructor === Mesh,
    ) && hasStockCameraBounds(object, runtimes) &&
      keepsVertices(object.material, runtimes) &&
      !hasGeometryMorphTargets(object.geometry);
    if (!stockBounds) return { object, triangles: 0 };
    if (object.frustumCulled && !frustum.intersectsObject(object))
      return undefined;
    if (object.geometry.boundingBox === null)
      object.geometry.computeBoundingBox();
    const local: Box3 | null = object.geometry.boundingBox;
    if (local === null || local.isEmpty()) return undefined;
    const bounds: Box3 = worldBoxOf(object, object.geometry, local);
    if (!frustum.intersectsBox(bounds)) return undefined;
    const ranges: readonly IDrawnMaterialRange[] = readDrawnRanges(object);
    let triangles: number = 0;
    for (let i: number = 0; i < ranges.length; ++i) {
      const range: IDrawnMaterialRange = ranges[i]!;
      triangles += Math.floor((range.end - range.start) / 3);
    }
    return {
      object,
      bounds,
      triangles,
      projected: projectedRectangle(bounds, projection),
      ...(raycast && { mesh: object }),
    };
  }
  return {
    projection,
    frustum,
    get inverse(): Matrix4 {
      return (inverse ??= projection.clone().invert());
    },
    get candidates(): readonly ICameraRayCandidate[] {
      if (!visited) {
        if (scene.overrideMaterial === null)
          scene.traverseVisible((object: Object3D): void => {
            const candidate: ICameraRayCandidate | undefined = judge(object);
            if (candidate !== undefined) candidates.push(candidate);
          });
        visited = true;
      }
      return candidates;
    },
    judge,
  };
}

function sameMatrix(
  stored: Float64Array,
  current: readonly number[],
): boolean {
  for (let i: number = 0; i < 16; ++i)
    if (!Object.is(stored[i], current[i])) return false;
  return true;
}
