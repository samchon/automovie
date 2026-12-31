import type { IAutoMovieCameraInspection } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { ICameraRayScene } from "./ICameraRayScene";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { TRIANGLE_RUN } from "./TRIANGLE_RUN";
import { TRIANGLE_RUNS } from "./TRIANGLE_RUNS";
import { meetsTriangleRun } from "./meetsTriangleRun";
import { meetsTriangleRunParent } from "./meetsTriangleRunParent";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { readTriangleRuns } from "./readTriangleRuns";
import { sampleCameraOcclusion } from "./sampleCameraOcclusion";

/** A camera five metres before the origin, with what a sample reads of the scene. */
function stage(target: THREE.Mesh, ...others: THREE.Object3D[]): {
  readonly cameraScene: ICameraRayScene;
  readonly sample: () => IAutoMovieCameraInspection.IWitnesses | undefined;
} {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.z = 5;
  scene.add(target, ...others);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  const cameraScene: ICameraRayScene = prepareCameraRayScene(scene, camera, STOCK_CAMERA_THREE);
  return {
    cameraScene,
    sample: (): IAutoMovieCameraInspection.IWitnesses | undefined =>
      sampleCameraOcclusion({
        scene,
        camera,
        target,
        bounds: new THREE.Box3().setFromObject(target),
        triangleBudget: Number.MAX_SAFE_INTEGER,
        worldCurrent: true,
        cameraScene,
      }),
  };
}

describe("sampleCameraOcclusion", (): void => {
  test("a ray tests only the triangle runs that it meets, for the hits of all triangles", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const target: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), material);
    const knot: THREE.Mesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.5, 0.2, 256, 32),
      material,
    );
    knot.position.set(0.3, -0.2, 2);
    knot.rotation.set(0.4, 0.7, -0.3);
    let reads: number = 0;
    for (const { geometry } of [target, knot]) {
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
      position.array = new Proxy(position.array, {
        get: (array, key): unknown => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(array, key, array);
        },
      });
    }

    const { sample } = stage(target, knot);
    const first: IAutoMovieCameraInspection.IWitnesses | undefined = sample();
    reads = 0;
    assert.deepEqual(sample(), first);
    // All of them would be nine coordinates of 28,480 triangles for nine rays.
    assert.ok(reads < (9 * 9 * 28_480) / 10, `${reads} coordinates were read`);

    // The same rays by Three alone, which tests every triangle.
    assert.ok(first !== undefined);
    const raycaster: THREE.Raycaster = new THREE.Raycaster(
      new THREE.Vector3(0, 0, 5),
      new THREE.Vector3(
        first.blocker!.x, first.blocker!.y, first.blocker!.z - 5,
      ).normalize(),
    );
    const hit: THREE.Intersection = raycaster.intersectObjects([target, knot])[0]!;
    assert.equal(hit.object, knot);
    assert.ok(hit.point.distanceTo(new THREE.Vector3().copy(first.blocker!)) < 1e-9);
  });

  test("counts fallback raycasts for nine fixed rays independently of run counts", (): void => {
    function runPlane(runCount: number, z: number): THREE.BufferGeometry {
      const positions: number[] = [];
      for (let run = 0; run < runCount; ++run) {
        const x0: number = -2 + (4 * run) / runCount;
        const x1: number = -2 + (4 * (run + 1)) / runCount;
        for (let tri = 0; tri < TRIANGLE_RUN; ++tri) {
          const a = [x0, -1, z];
          const b = [x1, -1, z];
          const c = [x1, 1, z];
          const d = [x0, 1, z];
          positions.push(...(tri % 2 === 0 ? [...a, ...b, ...c] : [...a, ...c, ...d]));
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(Float32Array.from(positions), 3),
      );
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return geometry;
    }
    function measure(runCount: number, nearStock: boolean): number {
      const target: THREE.Mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial(),
      );
      const fallbackGeometry = new THREE.BoxGeometry(1, 1, 1);
      const old = fallbackGeometry.getAttribute("position") as THREE.BufferAttribute;
      const normalized = new THREE.Uint16BufferAttribute(
        Uint16Array.from(old.array, (v) => Math.max(0, Math.min(65535, Math.round((v + 0.5) * 65535)))),
        3,
      );
      normalized.normalized = true;
      fallbackGeometry.setAttribute("position", normalized);
      fallbackGeometry.computeBoundingBox();
      fallbackGeometry.computeBoundingSphere();
      const fallback: THREE.Mesh = new THREE.Mesh(
        fallbackGeometry,
        new THREE.MeshBasicMaterial(),
      );
      fallback.position.z = 1;
      let visits: number = 0;
      Object.defineProperty(fallback, "raycast", {
        configurable: true,
        get: (): typeof THREE.Mesh.prototype.raycast => {
          ++visits;
          return THREE.Mesh.prototype.raycast;
        },
      });
      const others: THREE.Object3D[] = [];
      if (nearStock) {
        const stock = new THREE.Mesh(
          runPlane(runCount, 2),
          new THREE.MeshBasicMaterial(),
        );
        others.push(stock, fallback);
      } else {
        const far = new THREE.Mesh(
          runPlane(runCount, -2),
          new THREE.MeshBasicMaterial(),
        );
        others.push(fallback, far);
      }
      const { cameraScene, sample } = stage(target, ...others);
      void cameraScene.candidates;
      visits = 0;
      assert.ok(sample() !== undefined);
      return visits;
    }
    for (const runCount of [4, 8]) {
      assert.equal(measure(runCount, true), 1);
      assert.equal(measure(runCount, false), 9);
    }
  });

  test("a subject that rays cannot test is settled without a walk through the scene", (): void => {
    const target: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial(),
    );
    const scenery: THREE.Group = new THREE.Group();
    let visits: number = 0;
    Object.defineProperty(scenery, "visible", {
      get: (): boolean => {
        ++visits;
        return true;
      },
    });
    const { cameraScene, sample } = stage(target, scenery);
    visits = 0;
    assert.equal(sample(), undefined);
    assert.equal(visits, 0);
    assert.equal(cameraScene.candidates.length, 1);
    assert.equal(visits > 0, true);
  });

  test("retains runs per sample on nonextensible meshes, prunes separated halves with safe parent slack and budgets drawRange", (): void => {
    function buildRunGeometry(
      runCount: number,
      interleaved: boolean,
    ): THREE.BufferGeometry {
      const triangles: number = runCount * TRIANGLE_RUN;
      const positions: Float32Array = new Float32Array(triangles * 9);
      const midRun: number = runCount >>> 1;
      for (let run: number = 0; run < runCount; ++run) {
        const leftSide: boolean = interleaved ? run % 2 === 0 : run < midRun;
        const x0: number = leftSide ? -1 : 0.9;
        const x1: number = leftSide ? -0.9 : 1;
        for (let tri: number = 0; tri < TRIANGLE_RUN; ++tri) {
          const offset: number = (run * TRIANGLE_RUN + tri) * 9;
          const y0: number = -1 + (2 * tri) / TRIANGLE_RUN;
          const y1: number = -1 + (2 * (tri + 1)) / TRIANGLE_RUN;
          positions[offset] = x0;
          positions[offset + 1] = y0;
          positions[offset + 2] = 0;
          positions[offset + 3] = x1;
          positions[offset + 4] = y0;
          positions[offset + 5] = 0;
          positions[offset + 6] = x0;
          positions[offset + 7] = y1;
          positions[offset + 8] = 0;
        }
      }
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return geometry;
    }

    function buildCenterTriangle(): THREE.Mesh {
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(
          new Float32Array([0, 0.05, 0, -0.05, -0.05, 0, 0.05, -0.05, 0]),
          3,
        ),
      );
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      );
    }

    function countVertexReads(geometry: THREE.BufferGeometry): {
      readonly reset: () => void;
      readonly reads: () => number;
    } {
      let count: number = 0;
      const position: THREE.BufferAttribute = geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const raw: THREE.TypedArray = position.array;
      position.array = new Proxy(raw, {
        get: (array: THREE.TypedArray, key: string | symbol): unknown => {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++count;
          return Reflect.get(array, key, array);
        },
      });
      return {
        reset: (): void => {
          count = 0;
        },
        reads: (): number => count,
      };
    }

    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
    });
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
      -1,
      1,
      1,
      -1,
      0.1,
      20,
    );
    camera.position.set(0, 0, 5);
    camera.updateMatrixWorld();

    for (const runCount of [16, 32]) {
      const triangles: number = runCount * TRIANGLE_RUN;

      // 1. Fresh nonextensible vs extensible meshes through AutoMovieRenderInspectionCamera.observe:
      //    nine surviving rays build triangle runs once (9T reads), never 9*9T.
      for (const nonextensible of [true, false]) {
        const geometry: THREE.BufferGeometry = buildRunGeometry(runCount, false);
        const vertexReads = countVertexReads(geometry);
        if (nonextensible) Object.preventExtensions(geometry);
        const sideMesh: THREE.Mesh = new THREE.Mesh(geometry, material);
        const centerMesh: THREE.Mesh = buildCenterTriangle();
        const group: THREE.Group = new THREE.Group();
        group.add(sideMesh, centerMesh);
        const scene: THREE.Scene = new THREE.Scene();
        scene.add(group);
        scene.updateMatrixWorld(true);

        const first: IAutoMovieCameraInspection.IResult =
          AutoMovieRenderInspectionCamera.observe({
            scene,
            camera,
            target: group,
            triangleBudget: Number.MAX_SAFE_INTEGER,
          });
        assert.equal(first.occlusion.status, "witnesses");
        assert.equal(first.occlusion.samples.clear, 1);
        assert.equal(first.occlusion.samples.blocked, 0);
        assert.equal(vertexReads.reads(), 9 * triangles);

        // Second independent observe: extensible reuses TRIANGLE_RUNS (0 reads);
        // nonextensible builds once per sample (9T reads, not 9 * 9T).
        vertexReads.reset();
        const second: IAutoMovieCameraInspection.IResult =
          AutoMovieRenderInspectionCamera.observe({
            scene,
            camera,
            target: group,
            triangleBudget: Number.MAX_SAFE_INTEGER,
          });
        assert.deepEqual(second.occlusion, first.occlusion);
        assert.equal(vertexReads.reads(), nonextensible ? 9 * triangles : 0);

        // Budget rejection keeps zero run builds.
        vertexReads.reset();
        const overBudget: IAutoMovieCameraInspection.IResult =
          AutoMovieRenderInspectionCamera.observe({
            scene,
            camera,
            target: group,
            triangleBudget: triangles,
          });
        assert.equal(overBudget.occlusion.status, "unmeasured");
        assert.equal(vertexReads.reads(), 0);
      }

      // 2. An ordered hierarchy of 2 * runCount - 1 boxes, and the nine rays go down it together:
      //    separated halves need 9 tests of the root and 18 of its halves, and 0 leaf tests;
      //    interleaved halves force every inner node and all 9 * runCount leaf tests.
      for (const interleaved of [false, true]) {
        const geometry: THREE.BufferGeometry = buildRunGeometry(
          runCount,
          interleaved,
        );
        const position: THREE.BufferAttribute = geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const rawBoxes: Float64Array | null = readTriangleRuns(
          geometry,
          position,
          0,
          triangles * 3,
        );
        assert.ok(rawBoxes !== null);
        let leafBoxChecks: number = 0;
        const proxiedBoxes: Float64Array = new Proxy(rawBoxes, {
          get: (target: Float64Array, key: string | symbol): unknown => {
            if (
              typeof key === "string" &&
              /^\d+$/u.test(key) &&
              Number(key) % 6 === 0
            )
              ++leafBoxChecks;
            return Reflect.get(target, key, target);
          },
        });
        const kept = TRIANGLE_RUNS.get(geometry);
        assert.ok(kept !== undefined);
        TRIANGLE_RUNS.set(geometry, { ...kept, boxes: proxiedBoxes });

        const sideMesh: THREE.Mesh = new THREE.Mesh(geometry, material);
        const centerMesh: THREE.Mesh = buildCenterTriangle();
        const group: THREE.Group = new THREE.Group();
        group.add(sideMesh, centerMesh);
        const scene: THREE.Scene = new THREE.Scene();
        scene.add(group);
        scene.updateMatrixWorld(true);
        const cameraScene: ICameraRayScene = prepareCameraRayScene(
          scene,
          camera,
          STOCK_CAMERA_THREE,
        );
        const bounds: THREE.Box3 = new THREE.Box3().setFromObject(group);

        // The first sample builds the hierarchy with the runs.
        const firstSample = sampleCameraOcclusion({
          scene,
          camera,
          target: group,
          bounds,
          triangleBudget: Number.MAX_SAFE_INTEGER,
          worldCurrent: true,
          cameraScene,
        });
        assert.equal(firstSample?.clear, 1);
        const sideCandidate = cameraScene.candidates.find(
          (candidate): boolean => candidate.mesh === sideMesh,
        );
        assert.ok(sideCandidate?.stock?.hierarchy instanceof Float64Array);
        assert.equal(sideCandidate.stock.hierarchy.length, 6 * (2 * runCount - 1));

        let parentBoxChecks: number = 0;
        const rawTree: Float64Array = sideCandidate.stock.hierarchy;
        sideCandidate.stock.hierarchy = new Proxy(rawTree, {
          get: (target: Float64Array, key: string | symbol): unknown => {
            if (
              typeof key === "string" &&
              /^\d+$/u.test(key) &&
              Number(key) % 6 === 0
            )
              ++parentBoxChecks;
            return Reflect.get(target, key, target);
          },
        });
        leafBoxChecks = 0;
        const secondSample = sampleCameraOcclusion({
          scene,
          camera,
          target: group,
          bounds,
          triangleBudget: Number.MAX_SAFE_INTEGER,
          worldCurrent: true,
          cameraScene,
        });
        assert.deepEqual(secondSample, firstSample);
        assert.equal(parentBoxChecks, interleaved ? 9 * (runCount - 1) : 27);
        assert.equal(leafBoxChecks, interleaved ? 9 * runCount : 0);
      }
    }

    // 3. Parent slack safety: joining [-100, -99] with [0, 0] shrinks leaf slack
    //    from 199 to 100, so leaf slack on the parent falsely misses a parallel ray
    //    just inside the child's padded edge while meetsTriangleRunParent stays live.
    const childBox: Float64Array = Float64Array.from([-100, -1, -1, -99, 1, 1]);
    const parentBox: Float64Array = Float64Array.from([-100, -1, -1, 0, 1, 1]);
    const rayX: number = -100 - 2.5e-10;
    assert.equal(meetsTriangleRun(childBox, 0, rayX, 0, 5, 0, 0, -1), true);
    assert.equal(meetsTriangleRun(parentBox, 0, rayX, 0, 5, 0, 0, -1), false);
    assert.equal(
      meetsTriangleRunParent(parentBox, 0, rayX, 0, 5, 0, 0, -1),
      true,
    );
    // Nonfinite and indeterminate cases stay live.
    assert.equal(
      meetsTriangleRunParent(
        Float64Array.from([NaN, -1, -1, 0, 1, 1]),
        0,
        0,
        0,
        5,
        0,
        0,
        -1,
      ),
      true,
    );
    assert.equal(
      meetsTriangleRunParent(parentBox, 0, Infinity, 0, 5, 0, 0, -1),
      true,
    );

    // 4. Narrowed drawRange budgeting charges only drawn triangles, not the full buffer.
    const fullRuns: number = 16;
    const fullTriangles: number = fullRuns * TRIANGLE_RUN;
    const narrowedGeometry: THREE.BufferGeometry = buildRunGeometry(
      fullRuns,
      false,
    );
    narrowedGeometry.setDrawRange(0, TRIANGLE_RUN * 3);
    const narrowedReads = countVertexReads(narrowedGeometry);
    const narrowedSide: THREE.Mesh = new THREE.Mesh(narrowedGeometry, material);
    const narrowedCenter: THREE.Mesh = buildCenterTriangle();
    const narrowedGroup: THREE.Group = new THREE.Group();
    narrowedGroup.add(narrowedSide, narrowedCenter);
    const narrowedScene: THREE.Scene = new THREE.Scene();
    narrowedScene.add(narrowedGroup);
    narrowedScene.updateMatrixWorld(true);

    // Budget one below full count (fullTriangles) admits the narrowed 64 + 1 = 65 triangles.
    const admitted: IAutoMovieCameraInspection.IResult =
      AutoMovieRenderInspectionCamera.observe({
        scene: narrowedScene,
        camera,
        target: narrowedGroup,
        triangleBudget: fullTriangles,
      });
    assert.equal(admitted.occlusion.status, "witnesses");
    assert.equal(admitted.occlusion.samples.clear, 1);

    // Budget one below narrowed count (64 < 65) rejects with zero vertex reads.
    narrowedReads.reset();
    const rejected: IAutoMovieCameraInspection.IResult =
      AutoMovieRenderInspectionCamera.observe({
        scene: narrowedScene,
        camera,
        target: narrowedGroup,
        triangleBudget: TRIANGLE_RUN,
      });
    assert.equal(rejected.occlusion.status, "unmeasured");
    assert.equal(narrowedReads.reads(), 0);
  });
});
