import * as THREE from "three";

import { AutoMovieRenderSpaceGroupName } from "../../scene/buildSpace";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyShadowParticipation } from "./applyShadowParticipation";

const opaque = (): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial();
const blended = (): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ transparent: true });
const flags = (mesh: THREE.Object3D): [boolean, boolean] => [mesh.castShadow, mesh.receiveShadow];

describe("applyShadowParticipation", (): void => {
  test("lets ordinary meshes cast and receive, at any depth and of any mesh kind", (): void => {
    const root: THREE.Group = new THREE.Group();
    const nested: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), opaque());
    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), opaque(), 3);
    const holder: THREE.Group = new THREE.Group();
    holder.add(nested);
    root.add(holder, crowd);
    applyShadowParticipation(root);
    assert.deepEqual(flags(nested), [true, true]);
    assert.deepEqual(flags(crowd), [true, true]);
  });

  test("keeps every surface under a space group out of shadows, on both sides", (): void => {
    const root: THREE.Group = new THREE.Group();
    const space: THREE.Group = new THREE.Group();
    space.name = AutoMovieRenderSpaceGroupName;
    const floor: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), opaque());
    floor.castShadow = true;
    floor.receiveShadow = true;
    const inner: THREE.Group = new THREE.Group();
    inner.add(floor);
    space.add(inner);
    root.add(space);
    applyShadowParticipation(root);
    assert.deepEqual(flags(floor), [false, false]);
  });

  test("lets a blended surface receive but not cast, when any of its materials blends", (): void => {
    const root: THREE.Group = new THREE.Group();
    const globe: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(), blended());
    const mixed: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), [opaque(), blended()]);
    const light: THREE.PointLight = new THREE.PointLight();
    root.add(globe, mixed, light);
    applyShadowParticipation(root);
    assert.deepEqual(flags(globe), [false, true]);
    assert.deepEqual(flags(mixed), [false, true]);
    // A non-mesh keeps its own flags.
    assert.equal(light.castShadow, false);
  });
});
