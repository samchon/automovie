import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";

describe("listCameraSubjectMeshes", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();

  function mesh(
    material: THREE.Material | THREE.Material[] = new THREE.MeshBasicMaterial(),
  ): THREE.Mesh {
    return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  }

  function subject(...objects: THREE.Object3D[]): THREE.Group {
    const group: THREE.Group = new THREE.Group();
    group.add(...objects);
    return group;
  }

  test("lists the visible meshes the camera draws in traversal order", (): void => {
    const first: THREE.Mesh = mesh();
    const nested: THREE.Mesh = mesh();
    // Undrawn objects are skipped even when their vertex path is unsupported.
    const hidden: THREE.Group = subject(new THREE.Line());
    hidden.visible = false;
    const elsewhere: THREE.Points = new THREE.Points();
    elsewhere.layers.set(3);
    const listed: THREE.Mesh[] | undefined = listCameraSubjectMeshes(
      subject(first, hidden, elsewhere, subject(nested)),
      camera,
    );
    assert.ok(listed !== undefined);
    assert.equal(listed.length, 2);
    assert.equal(listed[0], first);
    assert.equal(listed[1], nested);
    assert.deepEqual(listCameraSubjectMeshes(subject(), camera), []);
  });

  test("refuses a drawn object whose vertices the CPU cannot reproduce", (): void => {
    const unsupported: readonly (readonly [string, () => THREE.Object3D])[] = [
      ["line", (): THREE.Object3D => new THREE.Line()],
      ["points", (): THREE.Object3D => new THREE.Points()],
      ["sprite", (): THREE.Object3D => new THREE.Sprite()],
      ["no positions", (): THREE.Object3D => new THREE.Mesh(new THREE.BufferGeometry())],
      ["subclass", (): THREE.Object3D => new THREE.InstancedMesh(new THREE.BoxGeometry(), undefined, 1)],
      [
        "before render hook",
        (): THREE.Object3D => {
          const hooked: THREE.Mesh = mesh();
          hooked.onBeforeRender = (): void => {};
          return hooked;
        },
      ],
      [
        "after render hook",
        (): THREE.Object3D => {
          const hooked: THREE.Mesh = mesh();
          hooked.onAfterRender = (): void => {};
          return hooked;
        },
      ],
      [
        "position morph",
        (): THREE.Object3D => {
          const morphed: THREE.Mesh = mesh();
          morphed.geometry.morphAttributes.position = [
            new THREE.BufferAttribute(new Float32Array(72), 3),
          ];
          return morphed;
        },
      ],
      ["shader", (): THREE.Object3D => mesh(new THREE.ShaderMaterial())],
      [
        "compile hook",
        (): THREE.Object3D => {
          const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
          material.onBeforeCompile = (): void => {};
          return mesh(material);
        },
      ],
      [
        "render hook of the material",
        (): THREE.Object3D => {
          const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
          material.onBeforeRender = (): void => {};
          return mesh(material);
        },
      ],
      [
        "displacement",
        (): THREE.Object3D =>
          mesh(new THREE.MeshStandardMaterial({ displacementMap: new THREE.Texture() })),
      ],
      [
        "one displacing group material",
        (): THREE.Object3D =>
          mesh([
            new THREE.MeshBasicMaterial(),
            new THREE.MeshStandardMaterial({ displacementMap: new THREE.Texture() }),
          ]),
      ],
    ];
    for (const [name, create] of unsupported)
      assert.equal(listCameraSubjectMeshes(subject(mesh(), create()), camera), undefined, name);
  });
});
