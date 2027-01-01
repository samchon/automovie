import type { IAutoMovieCameraInspection } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { DEPTH_ROUNDING } from "./DEPTH_ROUNDING";
import type { ICameraRayScene } from "./ICameraRayScene";
import { SAMPLE_OFFSETS } from "./SAMPLE_OFFSETS";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { TRIANGLE_RUN } from "./TRIANGLE_RUN";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { projectedRectangle } from "./projectedRectangle";
import { sampleCameraOcclusion } from "./sampleCameraOcclusion";

interface IFixture {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly target: THREE.Mesh;
}

function makeCamera(
  positionZ: number = 5,
  fov: number = 60,
  near: number = 0.1,
  far: number = 100,
): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  camera.position.set(0, 0, positionZ);
  camera.updateMatrixWorld();
  return camera;
}

function makeTarget(material: THREE.Material): THREE.Mesh {
  const target = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.01), material);
  target.name = "target";
  return target;
}

/** One run of TRIANGLE_RUN triangles covering [x0, x1] x [-1, 1] at depth z. */
function runTriangles(
  x0: number,
  x1: number,
  z: number,
): number[] {
  const out: number[] = [];
  const a = [x0, -1, z];
  const b = [x1, -1, z];
  const c = [x1, 1, z];
  const d = [x0, 1, z];
  for (let i = 0; i < TRIANGLE_RUN; ++i)
    out.push(...(i % 2 === 0 ? [...a, ...b, ...c] : [...a, ...c, ...d]));
  return out;
}

/** Strips on both sides of a thin central gap, one run per strip. */
function gapBlockers(
  runCount: number,
  edge: number = 0.18,
): number[] {
  const positions: number[] = [];
  const half = runCount / 2;
  for (let run = 0; run < half; ++run) {
    const x1 = run === half - 1 ? -edge : -2 + (2 - edge) * ((run + 1) / half);
    const x0 = -2 + (2 - edge) * (run / half);
    positions.push(...runTriangles(x0, x1, 2));
  }
  for (let run = 0; run < half; ++run) {
    const x0 = run === 0 ? edge : edge + (2 - edge) * (run / half);
    const x1 = edge + (2 - edge) * ((run + 1) / half);
    positions.push(...runTriangles(x0, x1, 2));
  }
  return positions;
}

function blockerMesh(
  positions: number[],
  material: THREE.Material,
  options: {
    readonly name?: string;
    readonly z?: number;
    readonly scale?: number;
  } = {},
): THREE.Mesh {
  const scale: number = options.scale ?? 1;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(Float32Array.from(positions.map((v) => v / scale)), 3),
  );
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = options.name ?? "blocker";
  mesh.position.z = options.z ?? 0;
  mesh.scale.setScalar(scale);
  return mesh;
}

function fixture(
  blocker: THREE.Mesh,
  options: { readonly camera?: THREE.PerspectiveCamera; readonly targetZ?: number } = {},
): IFixture {
  const scene = new THREE.Scene();
  const material = new THREE.MeshBasicMaterial();
  const target = makeTarget(material);
  target.position.z = options.targetZ ?? 0;
  const camera = options.camera ?? makeCamera();
  scene.add(target, blocker);
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  return { scene, camera, target };
}

/** Exhaustive Three raycasting over every drawn triangle in scene order. */
interface ICompleteWitnesses {
  readonly blocked: number;
  readonly clear: number;
  readonly uncertain: number;
  readonly blocker?: { readonly x: number; readonly y: number; readonly z: number };
  readonly blockerPath?: string;
}

function completeWitnesses(
  { scene, camera, target }: IFixture,
): ICompleteWitnesses {
  const bounds = new THREE.Box3().setFromObject(target);
  const cameraScene: ICameraRayScene = prepareCameraRayScene(
    scene,
    camera,
    STOCK_CAMERA_THREE,
  );
  const rectangle = projectedRectangle(bounds, cameraScene.projection);
  const targetObjects = new Set<THREE.Object3D>();
  target.traverse((object) => targetObjects.add(object));
  const targetMeshes: THREE.Mesh[] = [];
  const blockerMeshes: THREE.Mesh[] = [];
  // Enumerate scene meshes independently of production candidates.
  scene.traverseVisible((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!camera.layers.test(object.layers)) return;
    if (targetObjects.has(object)) targetMeshes.push(object);
    else blockerMeshes.push(object);
  });
  const nearDepth: number =
    camera.reversedDepth
      ? 1
      : camera.coordinateSystem === THREE.WebGLCoordinateSystem
        ? -1
        : 0;
  const innerDepth: number = nearDepth === 1 ? 0.5 : (1 + nearDepth) / 2;
  const inverse: THREE.Matrix4 = cameraScene.inverse;
  const result = { blocked: 0, clear: 0, uncertain: 0 } as {
    blocked: number;
    clear: number;
    uncertain: number;
    blocker?: { x: number; y: number; z: number };
    blockerPath?: string;
  };
  for (const u of SAMPLE_OFFSETS)
    for (const v of SAMPLE_OFFSETS) {
      const x: number = rectangle.minX + u * (rectangle.maxX - rectangle.minX);
      const y: number = rectangle.minY + v * (rectangle.maxY - rectangle.minY);
      const origin = new THREE.Vector3(x, y, nearDepth).applyMatrix4(inverse);
      const interior = new THREE.Vector3(x, y, innerDepth).applyMatrix4(inverse);
      const direction = interior.sub(origin).normalize();
      if (direction.lengthSq() === 0) continue;
      const raycaster = new THREE.Raycaster(origin.clone(), direction.clone());
      raycaster.layers.mask = camera.layers.mask;
      const closest = (meshes: THREE.Mesh[]): THREE.Intersection | undefined => {
        const hits = raycaster
          .intersectObjects(meshes, false)
          .filter((hit) => cameraScene.frustum.containsPoint(hit.point));
        let best: THREE.Intersection | undefined;
        for (const hit of hits)
          if (best === undefined || hit.distance < best.distance) best = hit;
        return best;
      };
      const subject = closest(targetMeshes);
      if (subject === undefined) continue;
      const epsilon: number = DEPTH_ROUNDING * Math.max(1, subject.distance);
      const blocker = blockerMeshes.length === 0 ? undefined : closest(blockerMeshes);
      if (blocker !== undefined && blocker.distance < subject.distance - epsilon) {
        ++result.blocked;
        if (result.blocker === undefined) {
          result.blocker = {
            x: blocker.point.x,
            y: blocker.point.y,
            z: blocker.point.z,
          };
          result.blockerPath = readRenderInspectionEntityPath({
            root: scene,
            object: blocker.object,
          });
        }
      } else if (blocker === undefined || blocker.distance > subject.distance + epsilon) {
        ++result.clear;
      } else {
        ++result.uncertain;
      }
    }
  return result;
}

// Eight binary32 spacings on the local coordinate magnitude, from float32 vertex input rounding.
const BINARY32_ULPS: number = 8;
const BINARY32_EPSILON: number = 2 ** -23;

function compare(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  target: THREE.Mesh,
): {
  readonly actual: IAutoMovieCameraInspection.IWitnesses | undefined;
  readonly expected: ICompleteWitnesses;
} {
  const bounds = new THREE.Box3().setFromObject(target);
  const cameraScene: ICameraRayScene = prepareCameraRayScene(
    scene,
    camera,
    STOCK_CAMERA_THREE,
  );
  const actual = sampleCameraOcclusion({
    scene,
    camera,
    target,
    bounds,
    triangleBudget: Number.MAX_SAFE_INTEGER,
    worldCurrent: true,
    cameraScene,
  });
  const expected = completeWitnesses({ scene, camera, target });
  if (expected.blocked === 0 && expected.clear === 0) {
    assert.equal(actual, undefined);
    return { actual, expected };
  }
  assert.ok(actual !== undefined, "expected witnesses");
  assert.equal(actual.blocked, expected.blocked);
  assert.equal(actual.clear, expected.clear);
  assert.equal(actual.uncertain ?? 0, expected.uncertain);
  if (expected.blocker === undefined) {
    assert.equal(actual.blocker, undefined);
    assert.equal(actual.blockerPath, undefined);
  } else {
    assert.ok(actual.blocker !== undefined);
    for (const axis of ["x", "y", "z"] as const) {
      const tolerance: number =
        BINARY32_ULPS * BINARY32_EPSILON * Math.max(1, Math.abs(expected.blocker[axis]));
      assert.ok(
        Math.abs(actual.blocker[axis] - expected.blocker[axis]) <= tolerance,
        `${axis}: ${actual.blocker[axis]} vs ${expected.blocker[axis]}`,
      );
    }
    assert.equal(actual.blockerPath, expected.blockerPath);
  }
  return { actual, expected };
}

describe("sampleCameraOcclusion complete traversal parity", (): void => {
  test("matches complete traversal for partial tile coverage, thin gaps and grazing rays at N and 2N runs", (): void => {
    const material = new THREE.MeshBasicMaterial();
    for (const runCount of [4, 8]) {
      const blocker = blockerMesh(gapBlockers(runCount), material);
      const { scene, camera, target } = fixture(blocker);
      const { actual } = compare(scene, camera, target);
      assert.ok(actual !== undefined);
      assert.ok(actual.blocked > 0 && actual.clear > 0);
      assert.equal(actual.blocked + actual.clear + (actual.uncertain ?? 0), 9);
    }
    // Representable edge on the central ray, perturbed to both sides, plus a narrow gap.
    for (const edge of [0, 2 ** -4, -(2 ** -4)]) {
      const blocker = blockerMesh(gapBlockers(4, edge), material, { z: 0 });
      const { scene, camera, target } = fixture(blocker);
      const { actual } = compare(scene, camera, target);
      assert.ok(actual !== undefined);
      assert.equal(actual.blocked + actual.clear + (actual.uncertain ?? 0), 9);
      if (edge > 0) assert.ok(actual.blocked > 0 && actual.clear > 0);
      if (edge < 0) assert.ok(actual.blocked > 0);
    }
    // Different projection and distance.
    const blocker = blockerMesh(gapBlockers(4), material);
    const { scene, target } = fixture(blocker);
    for (const camera of [makeCamera(4.5, 45), makeCamera(6, 70)]) {
      const { actual } = compare(scene, camera, target);
      assert.ok(actual !== undefined);
      assert.equal(actual.blocked + actual.clear + (actual.uncertain ?? 0), 9);
    }
  });

  test("matches complete traversal for equal-depth blockers and near/far clipping", (): void => {
    const material = new THREE.MeshBasicMaterial();
    const fullRuns = (z: number): number[] => [
      ...runTriangles(-2, 0, z),
      ...runTriangles(0, 2, z),
    ];
    assert.ok(fullRuns(2).length / 9 > TRIANGLE_RUN);
    // A multi-run blocker at the same depth as the target face stays uncertain.
    const equal = blockerMesh(fullRuns(0.005), material, { z: 0 });
    {
      const { scene, camera, target } = fixture(equal);
      const { actual, expected } = compare(scene, camera, target);
      assert.equal(actual, undefined);
      assert.deepEqual([expected.blocked, expected.clear, expected.uncertain], [0, 0, 9]);
    }
    // Two multi-run blockers at equal depth tie on the first in scene order, in both orders.
    for (const order of [["first", "second"], ["second", "first"]] as const) {
      const firstBlocker = blockerMesh(fullRuns(2), material, { name: order[0] });
      const secondBlocker = blockerMesh(fullRuns(2), material, { name: order[1] });
      const scene = new THREE.Scene();
      const target = makeTarget(material);
      const camera = makeCamera();
      scene.add(target, firstBlocker, secondBlocker);
      scene.updateMatrixWorld(true);
      const { actual, expected } = compare(scene, camera, target);
      assert.ok(actual !== undefined);
      assert.deepEqual([actual.blocked, actual.clear, actual.uncertain ?? 0], [9, 0, 0]);
      assert.deepEqual([expected.blocked, expected.clear, expected.uncertain], [9, 0, 0]);
      assert.equal(actual.blockerPath, order[0]);
    }
    // A blocker nearer than the near plane is clipped; a target beyond far is unmeasured.
    {
      const blocker = blockerMesh(gapBlockers(4), material);
      const { scene, target } = fixture(blocker);
      const near = compare(scene, makeCamera(5, 60, 3.5, 100), target);
      assert.ok(near.actual !== undefined);
      assert.deepEqual([near.expected.blocked, near.expected.clear, near.expected.uncertain], [0, 9, 0]);
      const far = compare(scene, makeCamera(5, 60, 0.1, 4.9), target);
      assert.equal(far.actual, undefined);
      assert.deepEqual([far.expected.blocked, far.expected.clear, far.expected.uncertain], [0, 0, 0]);
    }
  });

  test("matches complete traversal under extreme local mesh scales", (): void => {
    const material = new THREE.MeshBasicMaterial();
    for (const scale of [1e-4, 1e4]) {
      const blocker = blockerMesh(gapBlockers(4), material, { scale });
      const { scene, camera, target } = fixture(blocker);
      const { actual } = compare(scene, camera, target);
      assert.ok(actual !== undefined);
      assert.equal(actual.blocked + actual.clear + (actual.uncertain ?? 0), 9);
    }
  });
});
