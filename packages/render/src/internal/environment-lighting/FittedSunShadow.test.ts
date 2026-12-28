import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import * as THREE from "three";

import { FittedSunShadow } from "./FittedSunShadow";
import { keepShadows } from "./keepShadows";
import { prepareLensShadows } from "./prepareLensShadows";

/** A street of 300 m with a sun, posts at 2 m and 250 m and a tower behind the camera. */
function street(turn: number = 0, step: number = 0): {
  shadow: FittedSunShadow; sun: THREE.DirectionalLight; camera: THREE.PerspectiveCamera;
} {
  const scene: THREE.Scene = new THREE.Scene();
  const ground: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 300));
  ground.position.set(0, -0.05, -150);
  ground.receiveShadow = true;
  scene.add(ground);
  for (const z of [-2, -250, 30]) {
    const post: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 0.2));
    post.position.set(1, 2, z);
    post.castShadow = post.receiveShadow = true;
    scene.add(post);
  }
  const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
  sun.position.set(3, 4, 1);
  scene.add(sun);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 1000);
  camera.position.set(step, 1.7, 0);
  camera.rotation.y = turn;
  scene.add(camera);
  scene.updateMatrixWorld(true);
  const shadow: FittedSunShadow = new FittedSunShadow();
  shadow.updateMatrices(sun, camera);
  return { shadow, sun, camera };
}

function read(shadow: FittedSunShadow, depth: number, place: THREE.Vector3): THREE.Vector3 | null {
  const part: number = shadow._cascadeData.findIndex(({ x, y }: THREE.Vector4): boolean => depth >= x && depth < y);
  return part < 0 ? null : place.clone().applyMatrix4(shadow.getMatrix(part));
}

/** Four maps, with the foot and the top of the posts at 2 m and 250 m in a tile and its depth. */
function coversPosts(shadow: FittedSunShadow): void {
  const views: ReturnType<FittedSunShadow["views"]> = shadow.views();
  assert.equal(views.length, 4);
  for (const z of [-2, -250])
    for (const y of [0, 4]) {
      const at: THREE.Vector3 | null = read(shadow, -z, new THREE.Vector3(1, y, z));
      assert.ok(at !== null && at.z >= 0 && at.z <= 1, `${z} ${y} ${at?.toArray()}`);
      assert.ok(views.some(({ tile }: { tile: THREE.Vector4 }): boolean =>
        at.x >= tile.x && at.x <= tile.z && at.y >= tile.y && at.y <= tile.w));
    }
}

describe("FittedSunShadow", (): void => {
  test("covers a post at 2 m and one at 250 m, each within its tile and depth", (): void => {
    coversPosts(street().shadow);
  });

  test("moves by whole texels while the camera moves and turns", (): void => {
    const place: THREE.Vector3 = new THREE.Vector3(1, 0, -2);
    const views: [turn: number, step: number][] = [[0, 0], [0, 0.0137], [0, 0.41], [0.3, 0], [-0.1, 0.2]];
    const texels: number[] = views.flatMap(([turn, step]: [turn: number, step: number]): number[] => {
      const at: THREE.Vector3 | null = read(street(turn, step).shadow, 2, place);
      assert.ok(at !== null);
      return [at.x * 4096, at.y * 4096];
    });
    for (const [index, value] of texels.entries()) {
      const moved: number = value - texels[index % 2]!;
      assert.ok(Math.abs(moved - Math.round(moved)) < 1e-3, `${moved}`);
    }
  });

  test("adds what its texels need to the declared normal bias, once however often it is drawn", (): void => {
    const { shadow, sun, camera } = street();
    const needed: number = shadow.normalBias;
    assert.ok(needed > 0 && needed < 0.05, `${needed}`);
    shadow.normalBias = 0.25;
    shadow.updateMatrices(sun, camera);
    assert.ok(Math.abs(shadow.normalBias - 0.25 - needed) < 1e-12);
  });

  test("fits held bounds to each view as it fits those it reads, and reads again once they are let go", (): void => {
    const { shadow, sun, camera } = street();
    const scene: THREE.Object3D = sun.parent!;
    const fit = (): unknown => [
      shadow._cascadeData.map((range: THREE.Vector4): number[] => range.toArray()),
      shadow.views().map(({ matrix }): number[] => matrix.toArray()),
      shadow.normalBias,
    ];
    const views: unknown[] = [0, 0.4, 2].map((turn: number): unknown => {
      camera.rotation.y = turn;
      scene.updateMatrixWorld(true);
      shadow.updateMatrices(sun, camera);
      return fit();
    });
    shadow.held = shadow.measure(sun);
    // What stands in the scene is not read, so a scene without it gives the same.
    const [ground, ...posts] = scene.children.filter((object): boolean => object instanceof THREE.Mesh);
    ground!.visible = false;
    for (const [index, turn] of [0, 0.4, 2].entries()) {
      camera.rotation.y = turn;
      scene.updateMatrixWorld(true);
      shadow.updateMatrices(sun, camera);
      assert.deepEqual(fit(), views[index]);
    }
    shadow.held = null;
    for (const post of posts.slice(1)) post.visible = false;
    shadow.updateMatrices(sun, camera);
    assert.notDeepEqual(fit(), views[2]);
  });

  test("fits its maps to the view alone beside a body whose bounds are infinite", (): void => {
    const { shadow, sun, camera } = street();
    const body: THREE.Mesh = Object.assign(new THREE.Mesh(new THREE.SphereGeometry(1)), {
      boundingSphere: new THREE.Sphere(new THREE.Vector3(), Infinity),
    });
    body.castShadow = body.receiveShadow = true;
    sun.parent!.add(body);
    shadow.updateMatrices(sun, camera);
    coversPosts(shadow);
  });

  test("fits one map to a small thing seen from afar", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const ball: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(1));
    ball.castShadow = ball.receiveShadow = true;
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    camera.position.z = 40;
    scene.add(ball, sun, camera);
    scene.updateMatrixWorld(true);
    const shadow: FittedSunShadow = new FittedSunShadow();
    shadow.updateMatrices(sun, camera);
    assert.equal(shadow.views().length, 1);
    // The map is at most an eighth of an octave larger than the ball.
    assert.ok(shadow.getCamera(0).right < 1.0905077326652577 * 1.01);
    // Parts without a range draw nothing.
    assert.equal(shadow.getFrustum(1).intersectsSphere(new THREE.Sphere(new THREE.Vector3(), 1e6)), false);
  });

  test("shares one world shadow-extents traversal across multiple fitted suns in keepShadows and prepareLensShadows", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    for (let i: number = 0; i < 6; ++i) {
      const box: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1));
      box.position.set(i * 3, 1, -5 - i * 4);
      box.castShadow = box.receiveShadow = true;
      scene.add(box);
    }
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200);
    camera.position.set(0, 2, 5);
    scene.add(camera);
    const suns: { sun: THREE.DirectionalLight; shadow: FittedSunShadow }[] = [
      [3, 4, 1],
      [-4, 5, 2],
      [1, 6, -3],
    ].map(([x, y, z]) => {
      const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
      sun.position.set(x!, y!, z!);
      sun.castShadow = true;
      const shadow: FittedSunShadow = new FittedSunShadow();
      sun.shadow = shadow as unknown as THREE.DirectionalLightShadow;
      scene.add(sun);
      return { sun, shadow };
    });
    scene.updateMatrixWorld(true);

    // Baseline: unheld updateMatrices per sun.
    const baseline = suns.map(({ sun, shadow }) => {
      shadow.updateMatrices(sun, camera);
      return {
        ranges: shadow._cascadeData.map((r) => r.toArray()),
        views: shadow.views().map(({ matrix }) => matrix.toArray()),
      };
    });

    const traverseSpy = vi.spyOn(scene, "traverseVisible");
    try {
      const release = keepShadows(scene);
      try {
        // 1 traversal in keepShadows + 1 shared readShadowExtents traversal (not 1 + 3).
        assert.equal(traverseSpy.mock.calls.length, 2);
        suns.forEach(({ sun, shadow }, index) => {
          shadow.updateMatrices(sun, camera);
          assert.deepEqual(shadow._cascadeData.map((r) => r.toArray()), baseline[index]!.ranges);
          assert.deepEqual(shadow.views().map(({ matrix }) => matrix.toArray()), baseline[index]!.views);
        });
      } finally {
        release();
      }

      traverseSpy.mockClear();
      const wrap = prepareLensShadows(scene, camera.layers.mask);
      assert.ok(wrap !== undefined);
      assert.equal(traverseSpy.mock.calls.length, 2);
      wrap(camera, (): void => {
        suns.forEach(({ sun, shadow }, index) => {
          shadow.updateMatrices(sun, camera);
          assert.deepEqual(shadow._cascadeData.map((r) => r.toArray()), baseline[index]!.ranges);
          assert.deepEqual(shadow.views().map(({ matrix }) => matrix.toArray()), baseline[index]!.views);
        });
      });
    } finally {
      traverseSpy.mockRestore();
    }
  });
});
