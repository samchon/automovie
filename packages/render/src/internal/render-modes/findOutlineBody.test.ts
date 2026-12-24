import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IOutlineBody } from "./IOutlineBody";
import { findOutlineBody } from "./findOutlineBody";
import { listOutlineBodies } from "./listOutlineBodies";
import { makeOutlineBodyMaterial } from "./makeOutlineBodyMaterial";
import { numberOutlineBodies } from "./numberOutlineBodies";

test("gives a number back to its mesh, a copy's to the crowd it is of", (): void => {
  const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), makeOutlineBodyMaterial(), 5);
  const wall: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), makeOutlineBodyMaterial());
  const scene: THREE.Scene = new THREE.Scene().add(crowd, wall);
  numberOutlineBodies(scene);
  const bodies: IOutlineBody[] = listOutlineBodies(scene);
  assert.deepEqual(
    [0, 1, 5, 6].map((number: number): THREE.Mesh | undefined => findOutlineBody(bodies, number)?.mesh),
    [undefined, crowd, crowd, wall],
  );
});
