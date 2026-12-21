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
import { isLine } from "../three-kinds/isLine";
import { isMaterial } from "../three-kinds/isMaterial";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSprite } from "../three-kinds/isSprite";
import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";
import type { ISampleCameraOcclusionProps } from "./ISampleCameraOcclusionProps";
import { SAMPLE_OFFSETS } from "./SAMPLE_OFFSETS";
import { projectedRectangle } from "./projectedRectangle";
import { supportsRay } from "./supportsRay";

interface IPreparedStockRayMesh {
  readonly mesh: Mesh;
  readonly worldSphere: Sphere;
  readonly inverseMatrix: Matrix4;
  readonly boundingBox: Box3 | null;
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number> | null;
  readonly start: number;
  readonly end: number;
  readonly side: Side;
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

function prepareCandidate(mesh: Mesh): IRayCandidate {
  const material: Material | Material[] = mesh.material;
  const position = mesh.geometry.attributes.position;
  const index = mesh.geometry.index;
  if (
    !isMaterial(material) ||
    !(position instanceof BufferAttribute) ||
    position.normalized ||
    position.itemSize !== 3 ||
    (index !== null && (!(index instanceof BufferAttribute) || index.normalized))
  )
    return { mesh, stock: null };
  if (mesh.geometry.boundingSphere === null)
    mesh.geometry.computeBoundingSphere();
  const localSphere: Sphere | null = mesh.geometry.boundingSphere;
  if (localSphere === null) return { mesh, stock: null };
  const worldSphere: Sphere = localSphere.clone().applyMatrix4(mesh.matrixWorld);
  const inverseMatrix: Matrix4 = new Matrix4().copy(mesh.matrixWorld).invert();
  const drawRange = mesh.geometry.drawRange;
  const start: number = Math.max(0, drawRange.start);
  const count: number = index !== null ? index.count : position.count;
  const end: number = Math.min(count, drawRange.start + drawRange.count);
  return {
    mesh,
    stock: {
      mesh,
      worldSphere,
      inverseMatrix,
      boundingBox: mesh.geometry.boundingBox,
      positions: position.array,
      indices: index !== null ? index.array : null,
      start,
      end,
      side: material.side,
    },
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
  frustum: ISampleCameraOcclusionProps["frustum"],
  localRay: Ray,
  hitWorld: Vector3,
  best: IClosestRayHit | undefined,
  earlyStopDistance: number | undefined,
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
  let axisMode: number;
  let dkx: number;
  let dky: number;
  let dkz: number;
  if (adx >= ady && adx >= adz) {
    dkz = dx;
    if (dx >= 0) {
      axisMode = 0;
      dkx = dy;
      dky = dz;
    } else {
      axisMode = 1;
      dkx = dz;
      dky = dy;
    }
  } else if (ady >= adz) {
    dkz = dy;
    if (dy >= 0) {
      axisMode = 2;
      dkx = dz;
      dky = dx;
    } else {
      axisMode = 3;
      dkx = dx;
      dky = dz;
    }
  } else {
    dkz = dz;
    if (dz >= 0) {
      axisMode = 4;
      dkx = dx;
      dky = dy;
    } else {
      axisMode = 5;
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

  for (let i: number = candidate.start; i + 2 < candidate.end; i += 3) {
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

    const aox: number = pos[oA]! - ox;
    const aoy: number = pos[oA + 1]! - oy;
    const aoz: number = pos[oA + 2]! - oz;
    const box: number = pos[oB]! - ox;
    const boy: number = pos[oB + 1]! - oy;
    const boz: number = pos[oB + 2]! - oz;
    const cox: number = pos[oC]! - ox;
    const coy: number = pos[oC + 1]! - oy;
    const coz: number = pos[oC + 2]! - oz;

    let akx: number;
    let aky: number;
    let akz: number;
    let bkx: number;
    let bky: number;
    let bkz: number;
    let ckx: number;
    let cky: number;
    let ckz: number;
    if (axisMode === 0) {
      akz = aox;
      bkz = box;
      ckz = cox;
      akx = aoy;
      aky = aoz;
      bkx = boy;
      bky = boz;
      ckx = coy;
      cky = coz;
    } else if (axisMode === 1) {
      akz = aox;
      bkz = box;
      ckz = cox;
      akx = aoz;
      aky = aoy;
      bkx = boz;
      bky = boy;
      ckx = coz;
      cky = coy;
    } else if (axisMode === 2) {
      akz = aoy;
      bkz = boy;
      ckz = coy;
      akx = aoz;
      aky = aox;
      bkx = boz;
      bky = box;
      ckx = coz;
      cky = cox;
    } else if (axisMode === 3) {
      akz = aoy;
      bkz = boy;
      ckz = coy;
      akx = aox;
      aky = aoz;
      bkx = box;
      bky = boz;
      ckx = cox;
      cky = coz;
    } else if (axisMode === 4) {
      akz = aoz;
      bkz = boz;
      ckz = coz;
      akx = aox;
      aky = aoy;
      bkx = box;
      bky = boy;
      ckx = cox;
      cky = coy;
    } else {
      akz = aoz;
      bkz = boz;
      ckz = coz;
      akx = aoy;
      aky = aox;
      bkx = boy;
      bky = box;
      ckx = coy;
      cky = cox;
    }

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

/**
 * Finds bounded depth-order witnesses on ordinary rigid, opaque mesh surfaces.
 */
export function sampleCameraOcclusion(
  props: ISampleCameraOcclusionProps,
): IAutoMovieCameraInspection.IWitnesses | undefined {
  const { scene, camera, target, bounds, projection, frustum, triangleBudget } =
    props;
  if (scene.overrideMaterial !== null) return undefined;

  const rectangle: ICameraPixelRectangle = projectedRectangle(
    bounds,
    projection,
  );
  const candidates: Mesh[] = [];
  const targetMeshes: Set<Object3D> = new Set();
  target.traverse((object: Object3D): void => {
    targetMeshes.add(object);
  });

  if (props.worldCurrent !== true) scene.updateMatrixWorld();
  const world: Box3 = new Box3();
  const uncertainBounds: Box3[] = [];
  let triangles: number = 0;
  let supportedTarget: boolean = true;
  let unsupportedBlocker: boolean = false;
  function overlaps(region: ICameraPixelRectangle): boolean {
    return region.maxX >= rectangle.minX && region.minX <= rectangle.maxX &&
      region.maxY >= rectangle.minY && region.minY <= rectangle.maxY;
  }
  if (props.cameraScene !== undefined) {
    for (const candidate of props.cameraScene.candidates) {
      if (candidate.projected !== undefined && !overlaps(candidate.projected))
        continue;
      const onTarget: boolean = targetMeshes.has(candidate.object);
      if (candidate.mesh === undefined) {
        if (onTarget) supportedTarget = false;
        else if (candidate.bounds === undefined) unsupportedBlocker = true;
        else uncertainBounds.push(candidate.bounds);
      } else {
        triangles += candidate.triangles;
        if (triangles > triangleBudget) return undefined;
        candidates.push(candidate.mesh);
      }
    }
  } else scene.traverseVisible((object: Object3D): void => {
    if (triangles > triangleBudget || !object.layers.test(camera.layers))
      return;
    if (
      !isMesh(object) &&
      !isLine(object) &&
      !isPoints(object) &&
      !isSprite(object)
    )
      return;
    const onTarget: boolean = targetMeshes.has(object);
    if (!isMesh(object) || !supportsRay(object)) {
      if (onTarget) supportedTarget = false;
      else unsupportedBlocker = true;
      return;
    }
    const entries: number =
      object.geometry.index?.count ??
      object.geometry.getAttribute("position").count;
    const cost: number = Math.ceil(entries / 3);
    if (object.geometry.boundingBox === null) {
      if (triangles + cost > triangleBudget) {
        triangles += cost;
        return;
      }
      object.geometry.computeBoundingBox();
    }
    const local: Box3 | null = object.geometry.boundingBox;
    if (local === null || local.isEmpty()) return;
    world.copy(local).applyMatrix4(object.matrixWorld);
    if (!frustum.intersectsBox(world)) return;
    const region: ICameraPixelRectangle = projectedRectangle(world, projection);
    if (!overlaps(region)) return;
    triangles += cost;
    candidates.push(object);
  });
  if (!supportedTarget || triangles > triangleBudget || candidates.length === 0)
    return undefined;

  const raycaster: Raycaster = new Raycaster();
  raycaster.layers.mask = camera.layers.mask;
  const targetCandidates: IRayCandidate[] = [];
  const blockerCandidates: IRayCandidate[] = [];
  for (const mesh of candidates) {
    if (!mesh.layers.test(raycaster.layers)) continue;
    const prepared: IRayCandidate = prepareCandidate(mesh);
    if (targetMeshes.has(mesh)) targetCandidates.push(prepared);
    else blockerCandidates.push(prepared);
  }
  if (targetCandidates.length === 0) return undefined;

  const inverse: Matrix4 = props.cameraScene?.inverse ??
    new Matrix4().copy(projection).invert();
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

  function traceGroup(
    group: readonly IRayCandidate[],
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

  for (const u of SAMPLE_OFFSETS)
    for (const v of SAMPLE_OFFSETS) {
      const x: number = rectangle.minX + u * (rectangle.maxX - rectangle.minX);
      const y: number = rectangle.minY + v * (rectangle.maxY - rectangle.minY);
      raycaster.ray.origin.set(x, y, nearDepth).applyMatrix4(inverse);
      interior.set(x, y, innerDepth).applyMatrix4(inverse);
      raycaster.ray.direction
        .subVectors(interior, raycaster.ray.origin)
        .normalize();
      if (raycaster.ray.direction.lengthSq() === 0) continue;

      const subject: IClosestRayHit | undefined = traceGroup(
        targetCandidates,
        undefined,
      );
      if (subject === undefined) continue;
      const subjectDistance: number = subject.distance;
      const epsilon: number =
        32 * Number.EPSILON * Math.max(1, subjectDistance);
      const blocker: IClosestRayHit | undefined =
        blockerCandidates.length === 0
          ? undefined
          : traceGroup(
              blockerCandidates,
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
