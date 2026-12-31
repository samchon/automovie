import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readOccludedPoints } from "./readOccludedPoints";

interface IStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  wall: THREE.Mesh;
}

/** A camera five metres up +Z looking at a two-metre wall on the origin, facing it. */
function stage(): IStage {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  camera.position.set(0, 0, 5);
  const wall: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  scene.add(camera, wall);
  scene.updateMatrixWorld(true);
  return { scene, camera, wall };
}

describe("readOccludedPoints", (): void => {
  test("skips unneeded scene walks and casts only at materials that can hide a point", (): void => {
    const counts: number[][] = [];
    for (const size of [8, 16]) {
      let walks = 0;
      let casts = 0;
      class CountedScene extends THREE.Scene {
        public override traverseVisible(callback: (object: THREE.Object3D) => void): void {
          walks++;
          super.traverseVisible(callback);
        }
      }
      class Wall extends THREE.Mesh {
        public override raycast(caster: THREE.Raycaster, hits: THREE.Intersection[]): void {
          casts++;
          super.raycast(caster, hits);
        }
      }
      const scene = new CountedScene();
      const camera = new THREE.PerspectiveCamera();
      camera.position.z = 5;
      scene.add(camera);
      const glass = new THREE.MeshPhysicalMaterial({ transmission: 0.75 });
      for (let i = 0; i < size; i++) scene.add(new Wall(new THREE.PlaneGeometry(2, 2), glass));
      scene.updateMatrixWorld(true);
      const points = Array.from({ length: size }, () => ({ x: 0, y: 0, z: -1 }));
      assert.deepEqual(readOccludedPoints(scene, camera, []), []);
      assert.deepEqual(readOccludedPoints(scene, camera, points, 6), Array(size).fill(false));
      const unused = walks;
      assert.deepEqual(readOccludedPoints(scene, camera, points), Array(size).fill(false));
      const clear = casts;
      glass.transmission = 0.5;
      assert.deepEqual(readOccludedPoints(scene, camera, points), Array(size).fill(true));
      counts.push([unused, clear, casts - clear]);
    }
    assert.deepEqual(counts, [[0, 0, 8], [0, 0, 16]]);
  });

  test("prepares only the requested ray data and reads a shared material once per observation", (): void => {
    const counts: number[][] = [];
    for (const size of [8, 16]) {
      const { scene, camera, wall } = stage();
      const glass = new THREE.MeshPhysicalMaterial();
      let transmission = 0.75;
      let materials = 0;
      Object.defineProperty(glass, "transmission", {
        get() { materials++; return transmission; },
      });
      wall.material = glass;
      for (let i = 1; i < size; i++) scene.add(new THREE.Mesh(wall.geometry, glass));
      scene.updateMatrixWorld(true);
      const mask = camera.layers.mask;
      let layers = 0;
      let forwards = 0;
      Object.defineProperty(camera.layers, "mask", { get() { layers++; return mask; } });
      camera.matrixWorld.elements = new Proxy(camera.matrixWorld.elements, {
        get(target, key, receiver) {
          if (key === "8" || key === "9" || key === "10") forwards++;
          return Reflect.get(target, key, receiver);
        },
      });
      const points = Array.from({ length: size }, () => ({ x: 0, y: 0, z: -1 }));
      assert.deepEqual(readOccludedPoints(scene, camera, points, 6), Array(size).fill(false));
      const unused = layers;
      assert.deepEqual(readOccludedPoints(scene, camera, points), Array(size).fill(false));
      const clear = materials;
      transmission = 0.5;
      assert.deepEqual(readOccludedPoints(scene, camera, points), Array(size).fill(true));
      counts.push([unused, forwards, clear, materials - clear]);
    }
    assert.deepEqual(counts, [[0, 0, 1, 1], [0, 0, 1, 1]]);
  });

  test("checks the hit face and forgets material decisions between observations", (): void => {
    const { scene, camera, wall } = stage();
    const opaque = new THREE.MeshBasicMaterial();
    wall.material = [new THREE.MeshPhysicalMaterial({ transmission: 0.75 }), opaque];
    wall.geometry.addGroup(0, 3, 0);
    wall.geometry.addGroup(3, 3, 1);
    const points = [{ x: -0.5, y: 0, z: -1 }, { x: 0.5, y: 0, z: -1 }];
    assert.deepEqual(readOccludedPoints(scene, camera, points), [false, true]);
    opaque.visible = false;
    assert.deepEqual(readOccludedPoints(scene, camera, points), [false, false]);
  });

  test("leaves materials behind the first blocker unread for a single ray", (): void => {
    for (const size of [1, 2, 8, 16]) {
      const { scene, camera, wall } = stage();
      let reads = 0;
      const light = new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true });
      for (let i = 0; i < size; i++) {
        const material = new THREE.MeshPhysicalMaterial();
        Object.defineProperty(material, "transmission", {
          get() { reads++; return 1; },
        });
        scene.add(new THREE.Mesh(wall.geometry, material));
      }
      scene.updateMatrixWorld(true);
      const point = [{ x: 0, y: 0, z: -1 }];
      assert.deepEqual(readOccludedPoints(scene, camera, point), [true]);
      assert.equal(reads, 0);
      wall.material = light;
      assert.deepEqual(readOccludedPoints(scene, camera, point), [false]);
      assert.equal(reads, size);
    }
  });

  test("marks a point occluded only when drawn geometry lies on the sight line before it", (): void => {
    const { scene, camera } = stage();
    // Behind the wall; in front of it; behind but beside it; past its edge at a slant.
    assert.deepEqual(
      readOccludedPoints(scene, camera, [
        { x: 0, y: 0, z: -1 },
        { x: 0, y: 0, z: 1 },
        { x: 3, y: 0, z: -1 },
        { x: 0.5, y: 0.5, z: -5 },
      ], 0.01),
      [true, false, false, true],
    );
  });

  test("asks no further mesh once one hides the point", (): void => {
    const { scene, camera } = stage();
    const behind: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
    let asked: number = 0;
    behind.raycast = (): void => {
      ++asked;
    };
    scene.add(behind);
    scene.updateMatrixWorld(true);
    assert.deepEqual(
      readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: -1 }, { x: 3, y: 0, z: -1 }], 0.01),
      [true, false],
    );
    // Only the sight line past the wall.
    assert.equal(asked, 1);
  });

  test("does not let the surface a point lies on, within the tolerance, occlude it", (): void => {
    const { scene, camera } = stage();
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: -0.005 }], 0.01), [false]);
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: -0.02 }], 0.01), [true]);
  });

  test("never occludes a point within the tolerance of the eye", (): void => {
    const { scene, camera } = stage();
    assert.deepEqual(readOccludedPoints(scene, camera, [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 4.5 }], 0.5), [false, false]);
  });

  test("ignores geometry hidden by itself or by a hidden ancestor", (): void => {
    const hidden: IStage = stage();
    hidden.wall.visible = false;
    assert.deepEqual(readOccludedPoints(hidden.scene, hidden.camera, [{ x: 0, y: 0, z: -1 }], 0.01), [false]);
    const parented: IStage = stage();
    const group: THREE.Group = new THREE.Group();
    group.add(parented.wall);
    group.visible = false;
    parented.scene.add(group);
    parented.scene.updateMatrixWorld(true);
    assert.deepEqual(readOccludedPoints(parented.scene, parented.camera, [{ x: 0, y: 0, z: -1 }], 0.01), [false]);
  });

  test("sees through glass and past lines, and is stopped by a wall", (): void => {
    const { scene, camera, wall } = stage();
    const points = [{ x: 0, y: 0, z: -1 }];
    const glass: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ transmission: 0.9 });
    wall.material = glass;
    assert.deepEqual(readOccludedPoints(scene, camera, points), [false]);
    glass.transmission = 0.4;
    assert.deepEqual(readOccludedPoints(scene, camera, points), [true]);
    wall.material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3 });
    assert.deepEqual(readOccludedPoints(scene, camera, points), [false]);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1, 0.1, 1), new THREE.Vector3(1, 0.1, 1),
    ])));
    scene.updateMatrixWorld(true);
    assert.deepEqual(readOccludedPoints(scene, camera, points), [false]);
  });

  test("answers alike for a scene at any size without a stated tolerance", (): void => {
    for (const scale of [0.01, 1, 100]) {
      const { scene, camera } = stage();
      scene.scale.setScalar(scale);
      scene.updateMatrixWorld(true);
      // On the wall, a thousandth of its size behind it, and off to a side.
      assert.deepEqual(
        readOccludedPoints(scene, camera, [
          { x: 0.1 * scale, y: 0, z: 0 },
          { x: 0.1 * scale, y: 0, z: -0.002 * scale },
          { x: 3 * scale, y: 0, z: -1 * scale },
        ]),
        [false, true, false],
        `scale ${scale}`,
      );
    }
  });

  test("looks along the parallel sight lines of an orthographic camera", (): void => {
    const { scene } = stage();
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.updateMatrixWorld(true);
    // A line from the eye to the second point would meet the wall.
    assert.deepEqual(
      readOccludedPoints(scene, camera, [{ x: 0.5, y: 0, z: -5 }, { x: 1.5, y: 0, z: -5 }]),
      [true, false],
    );
  });

  test("lets the parts a point belongs to pass and not the rest of the body", (): void => {
    const { scene, camera, wall } = stage();
    const body: THREE.Group = new THREE.Group();
    const other: THREE.Group = new THREE.Group();
    scene.add(body, other);
    body.add(wall);
    scene.updateMatrixWorld(true);
    const points = [{ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: -1 }];
    assert.deepEqual(
      readOccludedPoints(scene, camera, points, undefined, [{ object: body }, { object: other }, undefined]),
      [false, true, true],
    );
    // A rigid surface is bound to no joint.
    assert.deepEqual(
      readOccludedPoints(scene, camera, points.slice(0, 1), undefined, [{ object: body, joints: ["elbow"] }]),
      [true],
    );
  });
});
