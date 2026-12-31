import type { IAutoMovieCameraInspection } from "@automovie/interface";
import {
  BackSide,
  Box3,
  BufferAttribute,
  FrontSide,
  Matrix4,
  Mesh,
  Object3D,
  Ray,
  Raycaster,
  Sphere,
  Vector3,
  WebGLCoordinateSystem,
  type Intersection,
  type Material,
  type Side,
} from "three";

import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { isMaterial } from "../three-kinds/isMaterial";
import { DEPTH_ROUNDING } from "./DEPTH_ROUNDING";
import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";
import type { ICameraRayCandidate } from "./ICameraRayCandidate";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { IPreparedStockRayMesh } from "./IPreparedStockRayMesh";
import type { ISampleCameraOcclusionProps } from "./ISampleCameraOcclusionProps";
import { SAMPLE_OFFSETS } from "./SAMPLE_OFFSETS";
import { TRIANGLE_RUN } from "./TRIANGLE_RUN";
import { buildTriangleRunHierarchy } from "./buildTriangleRunHierarchy";
import { projectedRectangle } from "./projectedRectangle";
import { readTriangleRunMasks } from "./readTriangleRunMasks";
import { readTriangleRuns } from "./readTriangleRuns";

/**
 * Finds bounded depth-order witnesses on ordinary rigid, opaque mesh surfaces.
 */
export function sampleCameraOcclusion(
  props: ISampleCameraOcclusionProps,
): IAutoMovieCameraInspection.IWitnesses | undefined {
  const { scene, camera, target, bounds, cameraScene, triangleBudget } = props;
  const { projection, frustum }: typeof cameraScene = cameraScene;
  if (scene.overrideMaterial !== null) return undefined;

  const rectangle: ICameraPixelRectangle = projectedRectangle(
    bounds,
    projection,
  );
  function overlaps(region: ICameraPixelRectangle | undefined): boolean {
    return region === undefined ||
      (region.maxX >= rectangle.minX && region.minX <= rectangle.maxX &&
        region.maxY >= rectangle.minY && region.minY <= rectangle.maxY);
  }

  if (props.worldCurrent !== true) scene.updateMatrixWorld();
  // A part of the subject that rays cannot test settles it without the scene.
  let supportedTarget: boolean = true;
  target.traverseVisible((object: Object3D): void => {
    if (!supportedTarget) return;
    const part: ICameraRayCandidate | undefined = cameraScene.judge(object);
    if (
      part !== undefined && part.mesh === undefined && overlaps(part.projected)
    )
      supportedTarget = false;
  });
  if (!supportedTarget) return undefined;

  const candidates: ICameraRayCandidate[] = [];
  const targetMeshes: Set<Object3D> = new Set();
  target.traverse((object: Object3D): void => {
    targetMeshes.add(object);
  });
  const uncertainBounds: Box3[] = [];
  let triangles: number = 0;
  let unsupportedBlocker: boolean = false;
  for (const candidate of cameraScene.candidates) {
    if (!overlaps(candidate.projected)) continue;
    if (candidate.mesh === undefined) {
      if (candidate.bounds === undefined) unsupportedBlocker = true;
      else uncertainBounds.push(candidate.bounds);
    } else {
      triangles += candidate.triangles;
      if (triangles > triangleBudget) return undefined;
      candidates.push(candidate);
    }
  }
  if (candidates.length === 0) return undefined;

  const raycaster: Raycaster = new Raycaster();
  raycaster.layers.mask = camera.layers.mask;
  const targetCandidates: IRayCandidate[] = [];
  const blockerCandidates: IRayCandidate[] = [];
  for (const candidate of candidates) {
    const mesh: Mesh = candidate.mesh!;
    if (!mesh.layers.test(raycaster.layers)) continue;
    if (candidate.stock === undefined) candidate.stock = prepareStock(mesh);
    const prepared: IRayCandidate = { mesh, stock: candidate.stock };
    if (targetMeshes.has(mesh)) targetCandidates.push(prepared);
    else blockerCandidates.push(prepared);
  }
  if (targetCandidates.length === 0) return undefined;

  const { inverse }: typeof cameraScene = cameraScene;
  const nearDepth: number = camera.reversedDepth
    ? 1
    : camera.coordinateSystem === WebGLCoordinateSystem
      ? -1
      : 0;
  const innerDepth: number = nearDepth === 1 ? 0.5 : (1 + nearDepth) / 2;
  const interior: Vector3 = new Vector3();
  const unknownHit: Vector3 = new Vector3();
  const localRay: Ray = new Ray();
  const hitWorld: Vector3 = new Vector3();
  const fallbackIntersections: Intersection[] = [];
  const witnesses: IAutoMovieCameraInspection.IWitnesses = {
    blocked: 0,
    clear: 0,
  };

  // The rays of all samples, so that the runs of a mesh are sorted out for all of
  // them at once. A sample without a direction keeps its place and is not traced.
  const rays: Ray[] = [];
  for (const u of SAMPLE_OFFSETS)
    for (const v of SAMPLE_OFFSETS) {
      const x: number = rectangle.minX + u * (rectangle.maxX - rectangle.minX);
      const y: number = rectangle.minY + v * (rectangle.maxY - rectangle.minY);
      const ray: Ray = new Ray();
      ray.origin.set(x, y, nearDepth).applyMatrix4(inverse);
      interior.set(x, y, innerDepth).applyMatrix4(inverse);
      ray.direction.subVectors(interior, ray.origin).normalize();
      rays.push(ray);
    }
  const packets: Map<IPreparedStockRayMesh, Uint16Array> = new Map();
  function masksOf(stock: IPreparedStockRayMesh): Uint16Array {
    let masks: Uint16Array | undefined = packets.get(stock);
    if (masks === undefined) {
      masks = readTriangleRunMasks(
        stock.runs!,
        stock.hierarchy!,
        rays.map((ray: Ray): Ray => ray.clone().applyMatrix4(stock.inverseMatrix)),
      );
      packets.set(stock, masks);
    }
    return masks;
  }

  function traceGroup(
    group: readonly IRayCandidate[],
    sample: number,
    earlyStopDistance: number | undefined,
  ): IClosestRayHit | undefined {
    let closest: IClosestRayHit | undefined;
    for (let c: number = 0; c < group.length; ++c) {
      const entry: IRayCandidate = group[c]!;
      if (entry.stock !== null) {
        closest = intersectStockCandidate(
          entry.stock,
          raycaster,
          frustum,
          localRay,
          hitWorld,
          closest,
          earlyStopDistance,
          1 << sample,
          masksOf,
        );
        if (
          earlyStopDistance !== undefined &&
          closest !== undefined &&
          closest.distance < earlyStopDistance
        )
          return closest;
      } else {
        fallbackIntersections.length = 0;
        entry.mesh.raycast(raycaster, fallbackIntersections);
        for (let h: number = 0; h < fallbackIntersections.length; ++h) {
          const hit: Intersection = fallbackIntersections[h]!;
          if (!frustum.containsPoint(hit.point)) continue;
          if (closest === undefined || hit.distance < closest.distance) {
            if (closest === undefined)
              closest = {
                object: hit.object,
                distance: hit.distance,
                point: hit.point.clone(),
              };
            else {
              closest.object = hit.object;
              closest.distance = hit.distance;
              closest.point.copy(hit.point);
            }
          }
        }
      }
    }
    return closest;
  }

  for (let sample: number = 0; sample < rays.length; ++sample) {
    raycaster.ray.copy(rays[sample]!);
    if (raycaster.ray.direction.lengthSq() === 0) continue;

    const subject: IClosestRayHit | undefined = traceGroup(
      targetCandidates,
      sample,
      undefined,
    );
    if (subject === undefined) continue;
    const subjectDistance: number = subject.distance;
    const epsilon: number =
      DEPTH_ROUNDING * Math.max(1, subjectDistance);
    const blocker: IClosestRayHit | undefined =
      blockerCandidates.length === 0
        ? undefined
        : traceGroup(
            blockerCandidates,
            sample,
            witnesses.blocker !== undefined
              ? subjectDistance - epsilon
              : undefined,
          );
    if (
      blocker !== undefined &&
      blocker.distance < subjectDistance - epsilon
    ) {
      ++witnesses.blocked;
      if (witnesses.blocker === undefined) {
        witnesses.blocker = {
          x: blocker.point.x,
          y: blocker.point.y,
          z: blocker.point.z,
        };
        witnesses.blockerPath =
          readRenderInspectionEntityPath({ root: scene, object: blocker.object });
      }
    } else if (
      !unsupportedBlocker &&
      !uncertainBounds.some((bounds: Box3): boolean =>
        bounds.containsPoint(raycaster.ray.origin) ||
        (raycaster.ray.intersectBox(bounds, unknownHit) !== null &&
          unknownHit.distanceTo(raycaster.ray.origin) <= subjectDistance + epsilon),
      ) &&
      (blocker === undefined || blocker.distance > subjectDistance + epsilon)
    ) {
      ++witnesses.clear;
    } else witnesses.uncertain = (witnesses.uncertain ?? 0) + 1;
  }
  return witnesses.blocked > 0 || witnesses.clear > 0 ? witnesses : undefined;
}

interface IRayCandidate {
  readonly mesh: Mesh;
  readonly stock: IPreparedStockRayMesh | null;
}

interface IClosestRayHit {
  object: Object3D;
  distance: number;
  readonly point: Vector3;
}

function prepareStock(mesh: Mesh): IPreparedStockRayMesh | null {
  const material: Material | Material[] = mesh.material;
  const position = mesh.geometry.attributes.position;
  const index = mesh.geometry.index;
  if (
    !isMaterial(material) ||
    !(position instanceof BufferAttribute) ||
    position.normalized ||
    position.itemSize !== 3 ||
    (index !== null &&
      (!(index instanceof
      BufferAttribute) ||
      index.normalized))
  )
    return null;
  if (mesh.geometry.boundingSphere === null)
    mesh.geometry.computeBoundingSphere();
  const localSphere: Sphere | null = mesh.geometry.boundingSphere;
  if (localSphere === null) return null;
  const worldSphere: Sphere = localSphere.clone().applyMatrix4(
    mesh.matrixWorld,
  );
  const inverseMatrix: Matrix4 = new Matrix4().copy(mesh.matrixWorld).invert();
  const drawRange = mesh.geometry.drawRange;
  const start: number = Math.max(0, drawRange.start);
  const count: number = index !== null ? index.count : position.count;
  const end: number = Math.min(count, drawRange.start + drawRange.count);
  return {
    mesh,
    worldSphere,
    inverseMatrix,
    boundingBox: mesh.geometry.boundingBox,
    position,
    positions: position.array,
    indices: index !== null ? index.array : null,
    start,
    end,
    side: material.side,
  };
}

/**
 * Watertight ray/triangle intersection matching Three r187 `Mesh.prototype.raycast`
 * and `Ray.prototype.intersectTriangle` (Woop, Benthin, Wald, JCGT 2013) without
 * per-ray matrix inversion or per-hit object allocation.
 */
function intersectStockCandidate(
  candidate: IPreparedStockRayMesh,
  raycaster: Raycaster,
  frustum: ICameraRayScene["frustum"],
  localRay: Ray,
  hitWorld: Vector3,
  best: IClosestRayHit | undefined,
  earlyStopDistance: number | undefined,
  bit: number,
  masksOf: (stock: IPreparedStockRayMesh) => Uint16Array,
): IClosestRayHit | undefined {
  const worldRay: Ray = raycaster.ray;
  if (!worldRay.intersectsSphere(candidate.worldSphere)) return best;
  localRay.copy(worldRay).applyMatrix4(candidate.inverseMatrix);
  if (
    candidate.boundingBox !== null &&
    !localRay.intersectsBox(candidate.boundingBox)
  )
    return best;

  const ox: number = localRay.origin.x;
  const oy: number = localRay.origin.y;
  const oz: number = localRay.origin.z;
  const dx: number = localRay.direction.x;
  const dy: number = localRay.direction.y;
  const dz: number = localRay.direction.z;
  const adx: number = Math.abs(dx);
  const ady: number = Math.abs(dy);
  const adz: number = Math.abs(dz);

  // Permute ray direction once per ray so kz is the maximal axis.
  let kx: number;
  let ky: number;
  let kz: number;
  let okx: number;
  let oky: number;
  let okz: number;
  let dkx: number;
  let dky: number;
  let dkz: number;
  if (adx >= ady && adx >= adz) {
    kz = 0;
    okz = ox;
    dkz = dx;
    if (dx >= 0) {
      kx = 1;
      ky = 2;
      okx = oy;
      oky = oz;
      dkx = dy;
      dky = dz;
    } else {
      kx = 2;
      ky = 1;
      okx = oz;
      oky = oy;
      dkx = dz;
      dky = dy;
    }
  } else if (ady >= adz) {
    kz = 1;
    okz = oy;
    dkz = dy;
    if (dy >= 0) {
      kx = 2;
      ky = 0;
      okx = oz;
      oky = ox;
      dkx = dz;
      dky = dx;
    } else {
      kx = 0;
      ky = 2;
      okx = ox;
      oky = oz;
      dkx = dx;
      dky = dz;
    }
  } else {
    kz = 2;
    okz = oz;
    dkz = dz;
    if (dz >= 0) {
      kx = 0;
      ky = 1;
      okx = ox;
      oky = oy;
      dkx = dx;
      dky = dy;
    } else {
      kx = 1;
      ky = 0;
      okx = oy;
      oky = ox;
      dkx = dy;
      dky = dx;
    }
  }
  if (dkz === 0) return best;

  const sx: number = dkx / dkz;
  const sy: number = dky / dkz;
  const sz: number = 1 / dkz;
  const side: Side = candidate.side;
  const isBackSide: boolean = side === BackSide;
  const backfaceCulling: boolean = isBackSide || side === FrontSide;
  const pos: ArrayLike<number> = candidate.positions;
  const idx: ArrayLike<number> | null = candidate.indices;
  const mesh: Mesh = candidate.mesh;
  const near: number = raycaster.near;
  const far: number = raycaster.far;
  let closest: IClosestRayHit | undefined = best;

  if (candidate.runs === undefined) {
    const built: Float64Array | null = readTriangleRuns(
      mesh.geometry,
      candidate.position,
      candidate.start,
      candidate.end,
    );
    candidate.runs = built;
    candidate.hierarchy =
      built === null ? null : buildTriangleRunHierarchy(built);
  }
  const masks: Uint16Array | null =
    candidate.runs === null ? null : masksOf(candidate);
  const step: number = 3 * TRIANGLE_RUN;
  let checked: number = masks === null ? Infinity : candidate.start;
  for (let i: number = candidate.start; i + 2 < candidate.end; i += 3) {
    if (i === checked) {
      checked += step;
      if ((masks![(i - candidate.start) / step]! & bit) === 0) {
        i = checked - 3;
        continue;
      }
    }
    let i0: number;
    let i1: number;
    let i2: number;
    if (idx === null) {
      i0 = i;
      i1 = i + 1;
      i2 = i + 2;
    } else {
      i0 = idx[i]!;
      i1 = idx[i + 1]!;
      i2 = idx[i + 2]!;
    }
    const oA: number = (isBackSide ? i2 : i0) * 3;
    const oB: number = i1 * 3;
    const oC: number = (isBackSide ? i0 : i2) * 3;

    const akx: number = pos[oA + kx]! - okx;
    const aky: number = pos[oA + ky]! - oky;
    const akz: number = pos[oA + kz]! - okz;
    const bkx: number = pos[oB + kx]! - okx;
    const bky: number = pos[oB + ky]! - oky;
    const bkz: number = pos[oB + kz]! - okz;
    const ckx: number = pos[oC + kx]! - okx;
    const cky: number = pos[oC + ky]! - oky;
    const ckz: number = pos[oC + kz]! - okz;

    const ax: number = akx - sx * akz;
    const ay: number = aky - sy * akz;
    const bx: number = bkx - sx * bkz;
    const by: number = bky - sy * bkz;
    const cx: number = ckx - sx * ckz;
    const cy: number = cky - sy * ckz;

    const u: number = cx * by - cy * bx;
    const v: number = ax * cy - ay * cx;
    const w: number = bx * ay - by * ax;
    if (backfaceCulling) {
      if (u < 0 || v < 0 || w < 0) continue;
    } else {
      if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    }
    const det: number = u + v + w;
    if (det === 0) continue;
    const tScaled: number = sz * (u * akz + v * bkz + w * ckz);
    if (det > 0 ? tScaled < 0 : tScaled > 0) continue;

    localRay.at(tScaled / det, hitWorld).applyMatrix4(mesh.matrixWorld);
    const distance: number = worldRay.origin.distanceTo(hitWorld);
    if (distance < near || distance > far) continue;
    if (!frustum.containsPoint(hitWorld)) continue;
    if (closest === undefined || distance < closest.distance) {
      if (closest === undefined)
        closest = { object: mesh, distance, point: hitWorld.clone() };
      else {
        closest.object = mesh;
        closest.distance = distance;
        closest.point.copy(hitWorld);
      }
      if (
        earlyStopDistance !== undefined &&
        distance < earlyStopDistance
      )
        return closest;
    }
  }
  return closest;
}
