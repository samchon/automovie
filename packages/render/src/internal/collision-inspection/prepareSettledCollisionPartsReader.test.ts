import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import * as THREE from "three";

import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { bindCollisionInstances } from "./bindCollisionInstances";
import { prepareSettledCollisionPartsReader } from "./prepareSettledCollisionPartsReader";

describe("settled collision parts", (): void => {
  test("shares displayed boxes without skipping each reader's part allowance", (): void => {
    const batch: IBatch = createBatch(new THREE.BoxGeometry(2, 2, 2), 4);
    const { root, mesh, matrices } = batch;
    const collect = prepareSettledCollisionPartsReader();
    mesh.position.x = 9;
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-3, 0, 0));
    mesh.setMatrixAt(1, new THREE.Matrix4().makeScale(0, 0, 0));
    mesh.setMatrixAt(2, new THREE.Matrix4().makeTranslation(2, 0, 0));
    mesh.setMatrixAt(3, new THREE.Matrix4().makeTranslation(10, 0, 0));
    root.updateMatrixWorld(true);
    try {
      const before: number = matrices.reads;
      const firstBudget = { parts: 1, posedVertices: 7 };
      const first = collect({ root }, firstBudget);
      assert.deepEqual(first.parts.map(boxCenter), [["crowd/slot/20", 6]]);
      assert.equal(first.truncated, true);
      assert.deepEqual(firstBudget, { parts: 0, posedVertices: 7 });

      const secondBudget = { parts: 1, posedVertices: 13 };
      const second = collect({ root }, secondBudget);
      assert.deepEqual(second, first);
      assert.deepEqual(secondBudget, { parts: 0, posedVertices: 13 });
      const throughReplay: number = matrices.reads - before;

      const widerBudget = { parts: 3, posedVertices: 17 };
      const wider = collect({ root }, widerBudget);
      assert.deepEqual(wider.parts.map(boxCenter), [
        ["crowd/slot/20", 6],
        ["crowd/slot/40", 11],
        ["crowd/slot/50", 19],
      ]);
      assert.equal(wider.truncated, false);
      assert.deepEqual(widerBudget, { parts: 0, posedVertices: 17 });
      assert.deepEqual(wider.parts[0]?.group, {
        id: "crowd",
        kind: "deformable-body",
      });
      assert.equal(wider.parts[0]?.region, "sparse-chunk");
      // The first reader checks the zero-scale row before the deferred box.
      assert.equal(throughReplay, 3);
      assert.equal(matrices.reads - before, 7);
    } finally {
      batch.dispose();
    }
  });

  test("keeps live non-box surfaces on their own geometry and vertex budget", (): void => {
    const shape: THREE.OctahedronGeometry = new THREE.OctahedronGeometry(1);
    const batch: IBatch = createBatch(shape, 1);
    const { root, mesh, matrices } = batch;
    const collect = prepareSettledCollisionPartsReader();
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 0, 0));
    root.updateMatrixWorld(true);
    try {
      const before: number = matrices.reads;
      const tight = { parts: 1, posedVertices: 0 };
      const first = collect({ root }, tight);
      assert.equal(first.parts[0]?.geometry?.kind, "envelope");
      assert.deepEqual(first.surfaces.get("crowd/slot/20")?.read(), {
        success: false,
        type: "budget",
      });
      assert.deepEqual(tight, { parts: 0, posedVertices: 0 });

      shape.scale(2, 1, 1);
      const enough = { parts: 1, posedVertices: 24 };
      const second = collect({ root }, enough);
      const posed = second.surfaces.get("crowd/slot/20")?.read();
      assert.ok(posed?.success);
      assert.equal(posed.surface.bounds.min.x, 1);
      assert.equal(posed.surface.bounds.max.x, 5);
      assert.deepEqual(enough, { parts: 0, posedVertices: 0 });
      assert.equal(matrices.reads - before, 2);
    } finally {
      batch.dispose();
    }
  });

  test("reads a custom instance matrix on each collection", (): void => {
    const batch: IBatch = createBatch(
      new THREE.BoxGeometry(),
      1,
      (geometry, material, count): THREE.InstancedMesh =>
        new SteppedInstancedMesh(geometry, material, count),
    );
    const { root, mesh } = batch;
    const collect = prepareSettledCollisionPartsReader();
    try {
      const first = collect({ root }, { parts: 1, posedVertices: 0 });
      const second = collect({ root }, { parts: 1, posedVertices: 0 });
      assert.deepEqual(first.parts.map(boxCenter), [["crowd/slot/20", 1]]);
      assert.deepEqual(second.parts.map(boxCenter), [["crowd/slot/20", 2]]);
      assert.ok(mesh instanceof SteppedInstancedMesh);
      assert.equal(mesh.steps, 2);
    } finally {
      batch.dispose();
    }
  });

  test("reads one stock center per film placement and restores it after motion inspection", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const batch: IBatch = createBatch(new THREE.BoxGeometry(), 3);
    const { root, mesh, matrices } = batch;
    const obstacleShape: THREE.BoxGeometry = new THREE.BoxGeometry();
    const obstacleMaterial: THREE.MeshBasicMaterial =
      new THREE.MeshBasicMaterial();
    const obstacle: THREE.Mesh = new THREE.Mesh(obstacleShape, obstacleMaterial);
    obstacle.name = "obstacle";
    obstacle.position.x = 0.75;
    root.add(obstacle);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      40,
    );
    camera.position.z = 10;
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    let placed: number = 0;
    function place(seconds: number): void {
      const shifted: boolean = seconds >= 0.375;
      const transform: THREE.Matrix4 = new THREE.Matrix4();
      mesh.setMatrixAt(0, transform.makeTranslation(shifted ? 8 : 0, 0, 0));
      mesh.setMatrixAt(1, transform.makeTranslation(20, 0, 0));
      mesh.setMatrixAt(
        2,
        shifted
          ? transform.makeScale(0, 0, 0)
          : transform.makeTranslation(30, 0, 0),
      );
      matrices.needsUpdate = true;
      placed = seconds;
      root.updateMatrixWorld(true);
    }
    const centerReads: number[] = [];
    const packets: IAutoMovieInspectionDiagnostics[] = [];
    try {
      for (const seconds of [0.25, 0.5, 0.25, 0.25]) {
        place(seconds);
        const before: number = matrices.reads;
        const version: number = matrices.version;
        let work: number | undefined;
        const observed: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
          name: "rigid stock",
          production: { scene: root, camera, seek: place, dispose: batch.dispose },
          geometry,
          collisions: createFilmProductionCollisionCache(),
          fps: 8,
          inspectionBudget: Number.MAX_SAFE_INTEGER,
          sample: {
            scene: root,
            camera,
            time: { filmTime: seconds, outputFrame: seconds * 8 },
            width: 640,
            height: 640,
            mode: "viewer",
            collisions: "motion",
            place: (next: number): void => {
              // Both center consumers are finished before the first seek.
              work ??= matrices.reads - before;
              place(next);
            },
          },
        });
        assert.equal(placed, seconds);
        assert.ok(matrices.version > version);
        const restored: THREE.Matrix4 = new THREE.Matrix4();
        mesh.getMatrixAt(0, restored);
        assert.equal(restored.elements[12], seconds === 0.25 ? 0 : 8);
        mesh.getMatrixAt(2, restored);
        assert.equal(restored.determinant(), seconds === 0.25 ? 1 : 0);
        assert.ok(work !== undefined);
        centerReads.push(work);
        packets.push(observed);
        const collision: IAutoMovieInspectionDiagnostics.IFinding[] =
          observed.findings.filter(({ check }) => check === "collision");
        assert.deepEqual(
          collision.map(({ paths, confidence, witness }) => [
            paths,
            confidence,
            witness.measurements?.[0]?.value,
          ]),
          seconds === 0.25
            ? [[["crowd/slot/20", "obstacle"], "confirmed", -0.25]]
            : [],
        );
      }
      assert.deepEqual(packets[2], packets[0]);
      assert.deepEqual(packets[3], packets[0]);
      assert.deepEqual(centerReads, [3, 3, 3, 3]);
    } finally {
      obstacleShape.dispose();
      obstacleMaterial.dispose();
      batch.dispose();
    }
  });
});

interface IBatch {
  root: THREE.Scene;
  mesh: THREE.InstancedMesh;
  matrices: ReadableInstanceMatrices;
  dispose(): void;
}

/** Observe reads of the caller-owned buffer through Three's native mesh. */
class ReadableInstanceMatrices extends THREE.InstancedBufferAttribute {
  public reads: number = 0;

  public constructor(count: number) {
    const data: Float32Array = new Float32Array(count * 16);
    super(data, 16);
    Object.defineProperty(this, "array", {
      get: (): Float32Array => {
        ++this.reads;
        return data;
      },
    });
  }
}

/** An authored instance reader that moves each slot on every read. */
class SteppedInstancedMesh extends THREE.InstancedMesh {
  public steps: number = 0;

  public override getMatrixAt(_index: number, matrix: THREE.Matrix4): THREE.Matrix4 {
    return matrix.makeTranslation(++this.steps, 0, 0);
  }
}

function createBatch(
  geometry: THREE.BufferGeometry,
  count: number,
  make: (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    count: number,
  ) => THREE.InstancedMesh = (shape, material, slots): THREE.InstancedMesh =>
    new THREE.InstancedMesh(shape, material, slots),
): IBatch {
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const mesh: THREE.InstancedMesh = make(geometry, material, count);
  const matrices: ReadableInstanceMatrices = new ReadableInstanceMatrices(
    count,
  );
  mesh.instanceMatrix = matrices;
  mesh.name = "stock";
  bindCollisionInstances(mesh, {
    id: "crowd",
    group: { id: "crowd", kind: "deformable-body" },
    region: "sparse-chunk",
    slots: Array.from(
      { length: count },
      (_value, index): number => 20 + index * 10,
    ),
  });
  root.add(mesh);
  return {
    root,
    mesh,
    matrices,
    dispose(): void {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

function boxCenter(
  part: IAutoMovieSceneCollision.IPart,
): readonly [string, number] {
  assert.ok(part.geometry?.kind === "shape");
  assert.equal(part.geometry.basis, "displayed");
  return [part.id, part.geometry.collider.pose.position.x];
}
