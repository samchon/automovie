import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { certifyBoxOcclusion } from "./certifyBoxOcclusion";
import { collectSceneVisibilityOverrides } from "./collectSceneVisibilityOverrides";
import { withScopedVisibility } from "./withScopedVisibility";

function createBox(
  size: readonly [number, number, number],
  position: readonly [number, number, number],
  material: THREE.Material | THREE.Material[] = new THREE.MeshStandardMaterial(),
): THREE.Mesh {
  const mesh: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    material,
  );
  mesh.position.set(...position);
  return mesh;
}

/** A 10 m square wall 0.5 m thick whose far face is 5.25 m before the eye. */
const createWall = (material?: THREE.Material | THREE.Material[]): THREE.Mesh =>
  createBox([10, 10, 0.5], [0, 0, -5], material);

const createEye = (): THREE.PerspectiveCamera =>
  new THREE.PerspectiveCamera(60, 1, 0.1, 100);

const hides = (
  wall: THREE.Mesh,
  target: THREE.Mesh,
  camera: THREE.Camera = createEye(),
): boolean =>
  certifyBoxOcclusion(camera, [wall, target], [target]).has(target);

describe("certifyBoxOcclusion (#9275)", (): void => {
  test("distinguishes each last drawable index from WebGL fixed restart", () => {
    for (const Type of [Uint8Array, Uint16Array]) {
      const restart = Type === Uint8Array ? 255 : 65535;
      const wall = createWall();
      const target = createBox([1, 1, 1], [0, 0, -10]);
      const geometry = wall.geometry;
      const original = geometry.getAttribute("position");
      assert.ok(original instanceof THREE.BufferAttribute);
      const index = Array.from(geometry.index!.array);
      const front = index[24]!;
      assert.equal(original.getZ(front), 0.25);
      const vertices = new THREE.BufferAttribute(new Float32Array(3 * (restart + 1)), 3);
      vertices.array.set(original.array);
      geometry.setAttribute("position", vertices);
      for (const id of [restart - 1, restart, restart - 1]) {
        vertices.copyAt(id, original, front);
        const remapped = index.map((i) => i === front ? id : i);
        geometry.setIndex(new THREE.BufferAttribute(new Type(remapped), 1));
        assert.equal(hides(wall, target), id !== restart);
      }
      geometry.setIndex(new THREE.BufferAttribute(Int16Array.from(index), 1));
      assert.equal(hides(wall, target), false);
      geometry.setIndex(new THREE.BufferAttribute(Uint16Array.from(index), 1, true));
      assert.equal(hides(wall, target), false);
    }
  });

  test("refuses shortened culling spheres, sheared axes and changed target storage", () => {
    const wall = createWall();
    const target = createBox([1, 1, 1], [0, 0, -10]);
    const eye = createEye();
    wall.geometry.computeBoundingSphere();
    const radius = wall.geometry.boundingSphere!.radius;
    assert.equal(hides(wall, target, eye), true);
    wall.geometry.boundingSphere!.radius = radius * (1 - 1e-7);
    assert.equal(hides(wall, target, eye), false);
    wall.geometry.boundingSphere!.radius = radius;
    wall.matrixAutoUpdate = false;
    wall.matrix.elements[4] = 1;
    assert.equal(hides(wall, target, eye), false);
    wall.matrix.elements[4] = 0;
    eye.matrixAutoUpdate = false;
    eye.matrix.elements[4] = 0.6;
    eye.matrix.elements[5] = 0.8;
    assert.equal(hides(wall, target, eye), false);
    eye.matrix.identity();
    const original = eye.projectionMatrix.clone();
    eye.projectionMatrix.elements[3] = 1;
    assert.equal(hides(wall, target, eye), false);
    eye.projectionMatrix.copy(original);
    assert.equal(hides(wall, target, eye), true);
    const position = target.geometry.getAttribute("position");
    assert.ok(position instanceof THREE.BufferAttribute);
    const saved = position.array;
    position.array = saved.slice();
    position.setX(0, 30);
    assert.equal(hides(wall, target, eye), false);
    position.array = saved;
    assert.equal(hides(wall, target, eye), true);
  });

  test("retains a target visible through two oppositely culled wall faces", (): void => {
    const faces = Array.from({ length: 6 }, () => new THREE.MeshBasicMaterial());
    const wall = createWall(faces);
    const target = createBox([1, 1, 1], [0, 0, -10]);
    const scene = new THREE.Scene().add(wall, target);
    const camera = createEye();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    // Independent first-hit identities at every centre of a small pixel grid.
    const pixels = (): string[] => {
      const visible: THREE.Mesh[] = [wall, target].filter((mesh) => mesh.visible);
      const probe = new THREE.Raycaster();
      const ids: string[] = [];
      for (let y = -8; y <= 8; ++y)
        for (let x = -8; x <= 8; ++x) {
          probe.setFromCamera(new THREE.Vector2(2 * x / 17, 2 * y / 17), camera);
          ids.push(probe.intersectObjects(visible)[0]?.object.uuid ?? "");
        }
      return ids;
    };
    const compare = (drawn: boolean): void => {
      const full = pixels();
      const overrides = collectSceneVisibilityOverrides(scene, camera, "beauty");
      withScopedVisibility(overrides, (): void => {
        assert.equal(target.visible, drawn);
        assert.deepEqual(pixels(), full);
      });
      assert.equal(target.visible, true);
    };
    compare(false);
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
    wall.updateMatrixWorld();
    target.updateMatrixWorld();
    assert.equal(hides(wall, target), true);
    // The near (+Z) face rejects the entering ray, the far (-Z) face rejects its exit.
    faces[4]!.side = THREE.BackSide;
    compare(true);
    assert.equal(ray.intersectObjects([wall, target])[0]?.object, target);
    assert.equal(hides(wall, target), false);
    faces[4]!.side = THREE.FrontSide;
    compare(false);
    assert.equal(hides(wall, target), true);
  });

  test("keeps the target when a physical blocker lies before the raster near plane", (): void => {
    const wall = createBox([1, 1, 0.01], [0, 0, -0.05]);
    wall.updateMatrixWorld();
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
    assert.ok(ray.intersectObject(wall).length > 0);
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -10])), false);
  });

  test("hides only a target wholly behind the wall and past its depth", (): void => {
    const wall: THREE.Mesh = createWall();
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -10])), true);
    // One side of the box reaches past the edge of the wall.
    assert.equal(hides(wall, createBox([1, 1, 1], [10.5, 0, -10])), false);
    // In front of the wall, and across it.
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -3])), false);
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -5])), false);
    // A near face level with the far face, then within one depth step of it.
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -5.75])), false);
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -5.7501])), false);
    assert.equal(hides(wall, createBox([1, 1, 1], [0, 0, -5.76])), true);
    // The wall itself is never hidden by itself.
    assert.equal(hides(wall, wall), false);
  });

  test("draws behind any wall that may let the target show", (): void => {
    const cases: Record<string, THREE.Mesh> = {
      transparent: createWall(
        new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }),
      ),
      cutout: createWall(new THREE.MeshStandardMaterial({ alphaTest: 0.5 })),
      invisible: createWall(
        new THREE.MeshStandardMaterial({ visible: false }),
      ),
      depthless: createWall(
        new THREE.MeshStandardMaterial({ depthWrite: false }),
      ),
      shader: createWall(new THREE.ShaderMaterial()),
      crossing: createBox([10, 10, 0.5], [0, 0, -0.2]),
      sheet: new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.MeshStandardMaterial(),
      ),
    };
    cases.sheet!.position.z = -5;
    const holed: THREE.Mesh = createWall();
    holed.geometry.setDrawRange(0, 33);
    cases.holed = holed;
    const layered: THREE.Mesh = createWall();
    layered.layers.set(1);
    cases.layered = layered;
    const clipped: THREE.Mesh = createWall();
    clipped.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    cases.clippedSphere = clipped;
    const proxied: THREE.Mesh = createWall();
    proxied.userData.automovieImageProxy = {};
    cases.proxied = proxied;
    const morphed: THREE.Mesh = createWall();
    morphed.morphTargetInfluences = [1];
    cases.morphed = morphed;

    for (const [name, wall] of Object.entries(cases))
      assert.equal(
        hides(wall, createBox([1, 1, 1], [0, 0, -10])),
        false,
        name,
      );
  });

  test("reads a material array through the groups that draw it", (): void => {
    const opaque = (): THREE.Material[] =>
      Array.from({ length: 6 }, () => new THREE.MeshStandardMaterial());
    const target = (): THREE.Mesh => createBox([1, 1, 1], [0, 0, -10]);
    assert.equal(hides(createWall(opaque()), target()), true);

    const glazed: THREE.Material[] = opaque();
    glazed[4]!.transparent = true;
    assert.equal(hides(createWall(glazed), target()), false);

    const open: THREE.Mesh = createWall(opaque());
    open.geometry.groups.pop();
    assert.equal(hides(open, target()), false);
  });

  test("keeps a target whose own drawing may pass in front", (): void => {
    const wall: THREE.Mesh = createWall();
    const behind = (material: THREE.MeshStandardMaterialParameters) =>
      createBox(
        [1, 1, 1],
        [0, 0, -10],
        new THREE.MeshStandardMaterial(material),
      );
    assert.equal(hides(wall, behind({ transparent: true })), true);
    assert.equal(hides(wall, behind({ depthTest: false })), false);
    assert.equal(hides(wall, behind({ depthFunc: THREE.AlwaysDepth })), false);
    assert.equal(hides(wall, behind({ polygonOffset: true })), false);
    assert.equal(hides(wall, behind({ stencilWrite: true })), false);

    const caster: THREE.Mesh = behind({});
    caster.castShadow = true;
    assert.equal(hides(wall, caster), false);
    for (const key of [
      "automovieOpaqueOcclusion",
      "automovieDeformationPadding",
      "automovieCertifiedLod",
    ]) {
      const marked: THREE.Mesh = behind({});
      marked.userData[key] = key === "automovieDeformationPadding" ? 0.1 : {};
      assert.equal(hides(wall, marked), false, key);
    }
  });

  test("follows the camera, its parent and an orthographic projection", (): void => {
    const wall: THREE.Mesh = createWall();
    const target: THREE.Mesh = createBox([1, 1, 1], [0, 0, -10]);
    const camera: THREE.PerspectiveCamera = createEye();
    const dolly: THREE.Group = new THREE.Group();
    dolly.add(camera);
    assert.equal(hides(wall, target, camera), true);
    dolly.position.x = 20;
    assert.equal(hides(wall, target, camera), false);
    dolly.position.x = 0;
    assert.equal(hides(wall, target, camera), true);

    const flat: THREE.OrthographicCamera = new THREE.OrthographicCamera(
      -5,
      5,
      5,
      -5,
      0.1,
      100,
    );
    assert.equal(hides(wall, target, flat), true);
    assert.equal(
      hides(wall, createBox([1, 1, 1], [5, 0, -10]), flat),
      false,
    );
  });

  test("certifies nothing under a scaled or oblique camera", (): void => {
    const scaled: THREE.PerspectiveCamera = createEye();
    scaled.scale.setScalar(2);
    const oblique: THREE.PerspectiveCamera = createEye();
    oblique.projectionMatrix.elements[2] = 0.1;
    for (const camera of [scaled, oblique])
      assert.equal(
        hides(createWall(), createBox([1, 1, 1], [0, 0, -10]), camera),
        false,
      );
  });

  test("tries one wall at a time and only the eight that look largest", (): void => {
    const target: THREE.Mesh = createBox([0.2, 0.2, 0.2], [0, 0, -10]);
    const halves: THREE.Mesh[] = [
      createBox([5, 10, 0.5], [-2.5, 0, -5]),
      createBox([5, 10, 0.5], [2.5, 0, -5]),
    ];
    assert.equal(
      certifyBoxOcclusion(createEye(), halves, [target]).size,
      0,
    );

    const small: THREE.Mesh = createBox([1, 1, 0.5], [0, 0, -5]);
    const asides: THREE.Mesh[] = Array.from({ length: 8 }, (_, i) =>
      createBox([4, 4, 0.5], [30 + i, 0, -5]),
    );
    assert.equal(
      certifyBoxOcclusion(createEye(), [...asides.slice(1), small], [target])
        .size,
      1,
    );
    assert.equal(
      certifyBoxOcclusion(createEye(), [...asides, small], [target]).size,
      0,
    );
  });

  test("rereads a target box only when its positions are marked changed", (): void => {
    const wall: THREE.Mesh = createWall();
    const target: THREE.Mesh = createBox([1, 1, 1], [0, 0, -10]);
    assert.equal(hides(wall, target), true);
    const position = target.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    position.setX(0, 30);
    assert.equal(hides(wall, target), true);
    position.needsUpdate = true;
    assert.equal(hides(wall, target), false);
  });

  test("covers with overlapping occluders, keeps thin gaps and silhouette-edge corners", (): void => {
    const eye: THREE.PerspectiveCamera = createEye();
    const wideTarget: THREE.Mesh = createBox([4, 1, 1], [0, 0, -10]);
    const left: THREE.Mesh = createBox([5, 10, 0.5], [-1.5, 0, -5]);
    const right: THREE.Mesh = createBox([5, 10, 0.5], [1.5, 0, -5]);
    assert.equal(certifyBoxOcclusion(eye, [left], [wideTarget]).size, 0);
    assert.equal(certifyBoxOcclusion(eye, [right], [wideTarget]).size, 0);
    assert.equal(certifyBoxOcclusion(eye, [left, right], [wideTarget]).size, 1);

    // A thin gap between two walls keeps the target drawn.
    const gappedLeft: THREE.Mesh = createBox([5, 10, 0.5], [-2.55, 0, -5]);
    const gappedRight: THREE.Mesh = createBox([5, 10, 0.5], [2.55, 0, -5]);
    assert.equal(
      certifyBoxOcclusion(eye, [gappedLeft, gappedRight], [wideTarget]).size,
      0,
    );

    // A target corner exactly on the wall's silhouette edge stays drawn; a
    // corner strictly inside it hides.
    const wall: THREE.Mesh = createWall();
    assert.equal(hides(wall, createBox([1, 1, 1], [9.5, 0, -10]), eye), false);
    assert.equal(hides(wall, createBox([1, 1, 1], [9.3, 0, -10]), eye), true);
  });

  test("distinguishes caster and non-caster occluders and targets in beauty", (): void => {
    const eye: THREE.PerspectiveCamera = createEye();
    const nonCasterOccluder: THREE.Mesh = createWall();
    const nonCasterTarget: THREE.Mesh = createBox([1, 1, 1], [0, 0, -10]);
    assert.equal(certifyBoxOcclusion(eye, [nonCasterOccluder], [nonCasterTarget]).size, 1);

    const casterTarget: THREE.Mesh = createBox([1, 1, 1], [0, 0, -10]);
    casterTarget.castShadow = true;
    assert.equal(certifyBoxOcclusion(eye, [nonCasterOccluder], [casterTarget]).size, 0);

    const casterOccluder: THREE.Mesh = createWall();
    casterOccluder.castShadow = true;
    assert.equal(certifyBoxOcclusion(eye, [casterOccluder], [nonCasterTarget]).size, 1);

    const inFront: THREE.Mesh = createBox([1, 1, 1], [0, 0, -3]);
    assert.equal(certifyBoxOcclusion(eye, [nonCasterOccluder], [inFront]).size, 0);
  });

  test("never hides a point an independent ray cast can see", (): void => {
    const wall: THREE.Mesh = createBox([6, 4, 0.4], [1, -0.5, -6]);
    wall.rotation.set(0.2, 0.6, -0.3);
    wall.updateMatrixWorld(true);
    const targets: THREE.Mesh[] = [];
    for (let x: number = -9; x <= 9; x += 1.5)
      for (let y: number = -6; y <= 6; y += 1.5)
        for (const z of [-9, -14, -22]) {
          const target: THREE.Mesh = createBox([1, 0.8, 1.2], [x, y, z]);
          target.rotation.set(0.1 * x, 0.2 * y, 0);
          target.updateMatrixWorld(true);
          targets.push(target);
        }
    const hidden: ReadonlySet<THREE.Mesh> = certifyBoxOcclusion(
      createEye(),
      [wall],
      targets,
    );
    assert.ok(hidden.size > 0 && hidden.size < targets.length);

    const caster: THREE.Raycaster = new THREE.Raycaster();
    const steps: readonly number[] = [-0.5, -0.25, 0, 0.25, 0.5];
    for (const target of hidden)
      for (const i of steps)
        for (const j of steps)
          for (const k of steps) {
            const point: THREE.Vector3 = target.localToWorld(
              new THREE.Vector3(i, 0.8 * j, 1.2 * k),
            );
            const distance: number = point.length();
            caster.set(new THREE.Vector3(), point.normalize());
            const hit = caster.intersectObject(wall)[0];
            assert.ok(hit !== undefined && hit.distance < distance);
          }
  });
});
