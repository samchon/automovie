import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { stockOpaqueDepthMaterial } from "../camera-inspection/stockOpaqueDepthMaterial";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { readClosedBox } from "./readClosedBox";

/**
 * Name the targets that opaque closed boxes provably hide from this camera
 * (#9275). A target left out of the answer is drawn.
 *
 * An occluder is a drawn, rigid, stock opaque mesh that {@link readClosedBox}
 * reads as a box lying wholly between the near and far planes, taken shrunk by
 * 1/256 of each extent. It counts for a target only when every corner of the
 * target's local box is farther than its farthest corner by more than the depth
 * buffer can confuse. A box is convex, so what holds at the corners holds for
 * every point of the target.
 *
 * One occluder hides a target when each sight line to the eight corners crosses
 * it. Several hide it together when the screen rectangle around the target, cut
 * to the view, divides into cells that each lie inside the outline of one of
 * them. A cell is divided at most six times, and one that stays partly open
 * leaves the target drawn, so no gap is ever taken for cover.
 *
 * Deforming, shadow-casting, depth-shifting or caller-certified targets are
 * never named, nor is anything under a reversed, oblique or scaled camera. Only
 * the eight occluders that look largest are tried. The cost is O(M log M) for M
 * meshes, then at most 64 sight lines a target and, for a target they leave, the
 * cells along the seams between occluders.
 *
 * The caller passes effectively visible meshes and applies the answer to the
 * beauty picture alone. Nothing of the scene or camera is changed.
 */
export function certifyBoxOcclusion(
  camera: THREE.Camera,
  meshes: readonly THREE.Mesh[],
  targets: readonly THREE.Mesh[],
): ReadonlySet<THREE.Mesh> {
  const hidden: Set<THREE.Mesh> = new Set();
  if (targets.length === 0) return hidden;
  const view: IView | null = readView(camera);
  if (view === null) return hidden;
  const occluders: IOccluder[] = [];
  for (const mesh of meshes) {
    const occluder: IOccluder | null = readOccluder(view, camera, mesh);
    if (occluder !== null) occluders.push(occluder);
  }
  if (occluders.length === 0) return hidden;
  occluders.sort((a: IOccluder, b: IOccluder): number => b.size - a.size);
  const tried: readonly IOccluder[] = occluders.slice(0, OCCLUDERS);

  for (const target of targets) {
    const corners: readonly ICorner[] | null = readTargetCorners(view, target);
    if (corners === null) continue;
    const before: readonly IOccluder[] = tried.filter(
      (occluder: IOccluder): boolean =>
        corners.every((corner: ICorner): boolean =>
          isPast(view, occluder, corner),
        ),
    );
    if (
      before.some((occluder: IOccluder): boolean =>
        corners.every((corner: ICorner): boolean =>
          covers(view, occluder, corner),
        ),
      ) ||
      (before.length > 1 && coversTogether(view, before, corners))
    )
      hidden.add(target);
  }
  return hidden;
}

interface IView {
  readonly perspective: boolean;
  readonly near: number;
  readonly far: number;
  readonly eye: THREE.Vector3;
  readonly forward: THREE.Vector3;
  readonly inverse: THREE.Matrix4;
  readonly projection: THREE.Matrix4;
}

interface ICorner {
  readonly point: THREE.Vector3;
  readonly depth: number;
}

interface IOccluder {
  readonly inverse: THREE.Matrix4;
  readonly min: readonly number[];
  readonly max: readonly number[];
  readonly depth: number;
  readonly size: number;
  /** Convex screen outline, with the vertical screen axis stored as `z`. */
  readonly outline: readonly IAutoMovieVector3[];
}

const OCCLUDERS: number = 8;
const SHRINK: number = 1 / 256;
const DEPTH_STEPS: number = 2 ** 24;
const DIVISIONS: number = 6;

/** Three scales a culling sphere by the longest column. Shear can stretch it farther. */
function orthogonalAxes(matrix: THREE.Matrix4): boolean {
  const x = new THREE.Vector3().setFromMatrixColumn(matrix, 0).normalize();
  const y = new THREE.Vector3().setFromMatrixColumn(matrix, 1).normalize();
  const z = new THREE.Vector3().setFromMatrixColumn(matrix, 2).normalize();
  return Math.max(Math.abs(x.dot(y)), Math.abs(x.dot(z)), Math.abs(y.dot(z))) <=
    16 * Number.EPSILON;
}

function readView(camera: THREE.Camera): IView | null {
  if (
    camera.reversedDepth ||
    camera.coordinateSystem !== THREE.WebGLCoordinateSystem
  )
    return null;
  updateWorldPlacement(camera);
  if (!orthogonalAxes(camera.matrixWorld)) return null;
  const world: readonly number[] = camera.matrixWorld.elements;
  for (let column: number = 0; column < 3; ++column) {
    const length: number = new THREE.Vector3()
      .fromArray(world, column * 4)
      .length();
    if (!(Math.abs(length - 1) < 1e-6)) return null;
  }
  const m: readonly number[] = camera.projectionMatrix.elements;
  if (!m.every(Number.isFinite) || m[2] !== 0 || m[6] !== 0 ||
      m[3] !== 0 || m[7] !== 0 || m[0] === 0 || m[5] === 0 ||
      m[1] !== 0 || m[4] !== 0) return null;
  const perspective: boolean = m[11] === -1 && m[15] === 0;
  if (perspective && (m[12] !== 0 || m[13] !== 0)) return null;
  if (!perspective && !(m[11] === 0 && m[15] === 1 && m[8] === 0 && m[9] === 0))
    return null;
  const near: number = perspective
    ? m[14]! / (m[10]! - 1)
    : (m[14]! + 1) / m[10]!;
  const far: number = perspective
    ? m[14]! / (m[10]! + 1)
    : (m[14]! - 1) / m[10]!;
  if (!(far > near) || !Number.isFinite(far - near)) return null;
  if (perspective && !(near > 0)) return null;
  return {
    perspective,
    near,
    far,
    eye: new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),
    forward: new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld),
    inverse: camera.matrixWorld.clone().invert(),
    projection: camera.projectionMatrix,
  };
}

function readOccluder(
  view: IView,
  camera: THREE.Camera,
  mesh: THREE.Mesh,
): IOccluder | null {
  if (!isRigid(mesh) || !camera.layers.test(mesh.layers)) return null;
  if (
    mesh.userData.automovieImageProxy !== undefined ||
    mesh.userData.automovieCertifiedLod !== undefined ||
    mesh.userData.automovieOpaqueOcclusion !== undefined
  )
    return null;
  const materials: readonly THREE.Material[] = readMaterials(mesh);
  if (
    !materials.every(
      (material: THREE.Material): boolean =>
        // Mixed culling can remove both the entry and exit face of a ray.
        material.side === materials[0]!.side &&
        material.visible &&
        stockOpaqueDepthMaterial(material),
    )
  )
    return null;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const box: THREE.Box3 | null = readClosedBox(geometry);
  if (box === null) return null;
  // A material array draws only its groups, so they must take every triangle.
  if (Array.isArray(mesh.material))
    for (let at: number = 0; at < 36; at += 3)
      if (
        !geometry.groups.some(
          (group): boolean =>
            group.start % 3 === 0 &&
            group.start <= at &&
            group.start + group.count >= at + 3 &&
            materials[group.materialIndex ?? -1] !== undefined,
        )
      )
        return null;

  updateWorldPlacement(mesh);
  const determinant: number = mesh.matrixWorld.determinant();
  if (!Number.isFinite(determinant) || determinant === 0) return null;
  if (mesh.frustumCulled && !orthogonalAxes(mesh.matrixWorld)) return null;
  // Three culls by this sphere, so a sphere short of the box may skip the wall.
  const sphere: THREE.Sphere | null = geometry.boundingSphere;
  const local: readonly THREE.Vector3[] = readBoxCorners(box);
  if (
    sphere !== null &&
    !local.every(
      (point: THREE.Vector3): boolean =>
        sphere.center.distanceTo(point) <= sphere.radius,
    )
  )
    return null;

  const bounds: THREE.Box3 = new THREE.Box3();
  let depth: number = -Infinity;
  for (const point of local) {
    point.applyMatrix4(mesh.matrixWorld);
    bounds.expandByPoint(point);
    const at: number = readDepth(view, point);
    if (!(at > view.near && at < view.far)) return null;
    depth = Math.max(depth, at);
  }
  const span: number = bounds.min.distanceToSquared(bounds.max);
  const extent: THREE.Vector3 = box.getSize(new THREE.Vector3());
  const shrunk: THREE.Box3 = new THREE.Box3(
    box.min.clone().addScaledVector(extent, SHRINK),
    box.max.clone().addScaledVector(extent, -SHRINK),
  );
  return {
    inverse: mesh.matrixWorld.clone().invert(),
    min: shrunk.min.toArray(),
    max: shrunk.max.toArray(),
    depth,
    size: view.perspective ? span / (depth * depth) : span,
    outline: AutoMovieGeometryMath.prepareConvexHull2D()(
      readBoxCorners(shrunk).map(
        (point: THREE.Vector3): IAutoMovieVector3 =>
          readScreen(view, point.applyMatrix4(mesh.matrixWorld)),
      ),
    ),
  };
}

function readTargetCorners(
  view: IView,
  mesh: THREE.Mesh,
): readonly ICorner[] | null {
  if (mesh.castShadow || !isRigid(mesh)) return null;
  if (
    mesh.userData.automovieOpaqueOcclusion !== undefined ||
    mesh.userData.automovieDeformationPadding !== undefined ||
    mesh.userData.automovieCertifiedLod !== undefined
  )
    return null;
  if (
    !readMaterials(mesh).every(
      (material: THREE.Material): boolean =>
        material.depthTest &&
        (material.depthFunc === THREE.LessEqualDepth ||
          material.depthFunc === THREE.LessDepth) &&
        !material.polygonOffset &&
        !material.stencilWrite,
    )
  )
    return null;
  const box: THREE.Box3 | null = readPositionBox(mesh.geometry);
  if (box === null) return null;
  updateWorldPlacement(mesh);
  const corners: ICorner[] = [];
  for (const point of readBoxCorners(box)) {
    point.applyMatrix4(mesh.matrixWorld);
    const depth: number = readDepth(view, point);
    if (!Number.isFinite(depth)) return null;
    corners.push({ point, depth });
  }
  return corners;
}

/** Whether the corner loses the depth test to every fragment of the occluder. */
function isPast(view: IView, occluder: IOccluder, corner: ICorner): boolean {
  const z: number = corner.depth;
  const margin: number =
    (view.perspective
      ? (4 * z * z) / (view.near * DEPTH_STEPS)
      : (4 * (view.far - view.near)) / DEPTH_STEPS) +
    1e-5 * Math.abs(z);
  return z > occluder.depth + margin;
}

/** Whether occluders, each nearer than the target, cover its screen rectangle. */
function coversTogether(
  view: IView,
  occluders: readonly IOccluder[],
  corners: readonly ICorner[],
): boolean {
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (const corner of corners) {
    const screen: IAutoMovieVector3 = readScreen(view, corner.point.clone());
    left = Math.min(left, screen.x);
    right = Math.max(right, screen.x);
    bottom = Math.min(bottom, screen.z);
    top = Math.max(top, screen.z);
  }
  // What falls outside the view is never drawn and needs no cover.
  left = Math.max(left, -1);
  right = Math.min(right, 1);
  bottom = Math.max(bottom, -1);
  top = Math.min(top, 1);
  return (
    left <= right &&
    bottom <= top &&
    coversCell(occluders, left, right, bottom, top, DIVISIONS)
  );
}

function coversCell(
  occluders: readonly IOccluder[],
  left: number,
  right: number,
  bottom: number,
  top: number,
  divisions: number,
): boolean {
  if (
    occluders.some(
      ({ outline }: IOccluder): boolean =>
        isInside(outline, left, bottom) &&
        isInside(outline, right, bottom) &&
        isInside(outline, right, top) &&
        isInside(outline, left, top),
    )
  )
    return true;
  if (divisions === 0) return false;
  const x: number = (left + right) / 2;
  const y: number = (bottom + top) / 2;
  const next: number = divisions - 1;
  return (
    coversCell(occluders, left, x, bottom, y, next) &&
    coversCell(occluders, x, right, bottom, y, next) &&
    coversCell(occluders, left, x, y, top, next) &&
    coversCell(occluders, x, right, y, top, next)
  );
}

/** Whether a screen point lies in a convex outline of either winding. */
function isInside(
  outline: readonly IAutoMovieVector3[],
  x: number,
  y: number,
): boolean {
  if (outline.length < 3) return false;
  let side: number = 0;
  for (let at: number = 0; at < outline.length; ++at) {
    const from: IAutoMovieVector3 = outline[at]!;
    const to: IAutoMovieVector3 = outline[(at + 1) % outline.length]!;
    const turn: number = Math.sign(
      (to.x - from.x) * (y - from.z) - (to.z - from.z) * (x - from.x),
    );
    if (turn === 0) continue;
    if (side !== 0 && turn !== side) return false;
    side = turn;
  }
  return true;
}

/** Project a world point in front of the eye, destroying the given vector. */
function readScreen(view: IView, point: THREE.Vector3): IAutoMovieVector3 {
  point.applyMatrix4(view.inverse).applyMatrix4(view.projection);
  return { x: point.x, y: 0, z: point.y };
}

function covers(view: IView, occluder: IOccluder, corner: ICorner): boolean {
  const z: number = corner.depth;
  const from: THREE.Vector3 = (
    view.perspective
      ? view.eye.clone()
      : corner.point.clone().addScaledVector(view.forward, view.near - z)
  ).applyMatrix4(occluder.inverse);
  const to: THREE.Vector3 = corner.point.clone().applyMatrix4(occluder.inverse);
  let enter: number = 0;
  let leave: number = 1;
  for (let axis: number = 0; axis < 3; ++axis) {
    const origin: number = from.getComponent(axis);
    const step: number = to.getComponent(axis) - origin;
    const min: number = occluder.min[axis]!;
    const max: number = occluder.max[axis]!;
    if (step === 0) {
      if (!(origin >= min && origin <= max)) return false;
      continue;
    }
    const a: number = (min - origin) / step;
    const b: number = (max - origin) / step;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter <= leave;
}

/** A plain mesh whose vertices stand where its geometry and matrix put them. */
function isRigid(mesh: THREE.Mesh): boolean {
  return (
    !(mesh instanceof THREE.SkinnedMesh) &&
    !(mesh instanceof THREE.InstancedMesh) &&
    !isBatchedMesh(mesh) &&
    mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender &&
    (mesh.morphTargetInfluences?.length ?? 0) === 0 &&
    Object.keys(mesh.geometry.morphAttributes).length === 0 &&
    readVertexDeformations(mesh).length === 0
  );
}

function readMaterials(mesh: THREE.Mesh): readonly THREE.Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function readDepth(view: IView, point: THREE.Vector3): number {
  return -point.clone().applyMatrix4(view.inverse).z;
}

function readBoxCorners(box: THREE.Box3): THREE.Vector3[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].map(
    (code: number): THREE.Vector3 =>
      new THREE.Vector3(
        code & 1 ? box.max.x : box.min.x,
        code & 2 ? box.max.y : box.min.y,
        code & 4 ? box.max.z : box.min.z,
      ),
  );
}

const POSITION_BOXES: WeakMap<
  THREE.BufferAttribute,
  { readonly array: THREE.TypedArray; readonly version: number; readonly box: THREE.Box3 | null }
> = new WeakMap();

/** The box of every stored position, reread when the attribute's version moves. */
function readPositionBox(geometry: THREE.BufferGeometry): THREE.Box3 | null {
  const position = geometry.getAttribute("position");
  if (!(position instanceof THREE.BufferAttribute) ||
      !(position.array instanceof Float32Array) ||
      position.gpuType !== THREE.FloatType || position.itemSize !== 3 ||
      position.normalized || position.array.length !== 3 * position.count) return null;
  const known = POSITION_BOXES.get(position);
  if (known !== undefined && known.version === position.version && known.array === position.array)
    return known.box;
  const read: THREE.Box3 = new THREE.Box3().setFromBufferAttribute(position);
  const box: THREE.Box3 | null =
    !read.isEmpty() &&
    Number.isFinite(
      read.min.x +
        read.min.y +
        read.min.z +
        read.max.x +
        read.max.y +
        read.max.z,
    )
      ? read
      : null;
  POSITION_BOXES.set(position, { array: position.array, version: position.version, box });
  return box;
}
