import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";

test("lists meshes that admit exact camera-edge measurements", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  function mesh(
    material: THREE.Material = new THREE.MeshBasicMaterial(),
  ): THREE.Mesh {
    return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  }
  const first: THREE.Mesh = mesh();
  const second: THREE.Mesh = mesh();
  const hidden: THREE.Mesh = mesh();
  hidden.visible = false;
  const elsewhere: THREE.Mesh = mesh();
  elsewhere.layers.set(3);
  const root: THREE.Group = new THREE.Group();
  root.add(first, hidden, elsewhere);
  const nested: THREE.Group = new THREE.Group();
  nested.add(second);
  root.add(nested);
  const listed: THREE.Mesh[] | undefined = listCameraSubjectMeshes(
    root,
    camera,
  );
  assert.equal(
    listed !== undefined &&
      listed.length === 2 &&
      listed[0] === first &&
      listed[1] === second,
    true,
    "listed",
  );

  function unsupported(object: THREE.Object3D): boolean {
    const group: THREE.Group = new THREE.Group();
    group.add(object);
    return listCameraSubjectMeshes(group, camera) === undefined;
  }
  assert.deepEqual(unsupported(new THREE.Line()), true, "line");
  assert.deepEqual(
    unsupported(mesh(new THREE.ShaderMaterial())),
    true,
    "shader",
  );
  const displaced: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
    displacementMap: new THREE.Texture(),
  });
  assert.deepEqual(unsupported(mesh(displaced)), true, "displacement");
  const morphed: THREE.Mesh = mesh();
  morphed.geometry.morphAttributes.position = [
    new THREE.BufferAttribute(new Float32Array(72), 3),
  ];
  assert.deepEqual(unsupported(morphed), true, "morph");
});
