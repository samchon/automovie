import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { AutoMovieRenderSpaceGroupName } from "../../scene/geometry/buildSpace";
import { buildSceneSpace } from "../scene-assembly/buildSceneSpace";
import { BLENDED_PROJECTIONS } from "./BLENDED_PROJECTIONS";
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

  test("keeps a built guide surface out of shadows wherever it hangs", (): void => {
    const space: THREE.Group = buildSceneSpace({
      id: "yard",
      surfaces: [{
        id: "floor",
        kind: "floor",
        polygon: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 2 },
          { x: 2, y: 0, z: 2 },
          { x: 2, y: 0, z: 0 },
        ],
        height: { kind: "constant", value: 0 },
      }],
      walkable: ["floor"],
    });
    const floor: THREE.Object3D | undefined = space.getObjectByName("floor");
    assert.ok(floor !== undefined);
    const elsewhere: THREE.Group = new THREE.Group();
    elsewhere.add(floor);
    applyShadowParticipation(elsewhere);
    assert.deepEqual(flags(floor), [false, false]);
  });

  test("keeps the shadow of an object that only shares the name of a space group", (): void => {
    const named: THREE.Group = new THREE.Group();
    named.name = AutoMovieRenderSpaceGroupName;
    const crate: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), opaque());
    named.add(crate);
    applyShadowParticipation(named);
    assert.deepEqual(flags(crate), [true, true]);
  });

  test("lets a blended surface cast and receive with a projection that lets light by", (): void => {
    const root: THREE.Group = new THREE.Group();
    const globe: THREE.Mesh = new THREE.Mesh(new THREE.SphereGeometry(), blended());
    const mixed: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), [opaque(), blended()]);
    const wall: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), opaque());
    const light: THREE.PointLight = new THREE.PointLight();
    root.add(globe, mixed, wall, light);
    applyShadowParticipation(root);
    for (const mesh of [globe, mixed]) {
      assert.deepEqual(flags(mesh), [true, true]);
      assert.equal(mesh.customDepthMaterial, BLENDED_PROJECTIONS.depth);
      assert.equal(mesh.customDistanceMaterial, BLENDED_PROJECTIONS.distance);
    }
    // An opaque mesh keeps the projection it shares.
    assert.equal(wall.customDepthMaterial, undefined);
    // A non-mesh keeps its own flags.
    assert.equal(light.castShadow, false);
  });
});
