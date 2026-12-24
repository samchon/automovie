import type {
  IAutoMovieMaterial,
  IAutoMovieResolvedRig,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { prepareStagedLayers } from "./prepareStagedLayers";
import { surfaceOfLink } from "./surfaceOfLink";

function stand(): IAutoMovieResolvedRig {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "stand",
        location: { file: "rigs.ts", line: 1, column: 1 },
        links: [{ id: "stand", mass: null, solids: [] }],
        joints: [],
      },
    });
  assert.ok(admitted.success);
  return admitted.value;
}

const FOAM: IAutoMovieMaterial = {
  id: "foam", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1 }, metallic: 0, roughness: 1,
  emissive: null, opacity: 1, baseColorTexture: null,
} as IAutoMovieMaterial;

describe("the drawn matter over a link", (): void => {
  test("belongs to the link that moves the mesh, a mirrored one still turned outward", (): void => {
    const object: THREE.Group = new THREE.Group();
    const arm: THREE.Group = new THREE.Group();
    const plate: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    plate.scale.x = -1;
    arm.add(plate);
    object.add(arm, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
    const links: ReadonlyMap<THREE.Object3D, number> = new Map<THREE.Object3D, number>([[object, 0], [arm, 1]]);
    assert.equal(surfaceOfLink(object, links, 0, new THREE.Matrix4(), null).indices.length, 36);
    const { positions, indices } = surfaceOfLink(object, links, 1, new THREE.Matrix4(), null);
    assert.equal(indices.length, 6);
    const [a, b, c] = [0, 1, 2].map((side) => new THREE.Vector3().fromArray(positions as number[], 3 * indices[side]!)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    assert.ok(b.sub(a).cross(c.sub(a)).z > 0);
    assert.equal(surfaceOfLink(object, links, 0, new THREE.Matrix4(), new Set([arm])).indices.length, 0);
  });

  test("is none for a motion without it", (): void => {
    const object: THREE.Group = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
    const bind = prepareStagedLayers({ object, parts: new Map() }, stand(), Float64Array.of(0, 0, 0, 0, 0, 0, 1), new Map());
    const motion = { layers: [{ id: "foam", body: 1, link: 0, material: FOAM, repose: 180, patches: [], lays: [], by: null, given: [] }] };
    assert.equal(bind({ motion, body: 0, interval: { start: 0, end: 1 } } as unknown as Parameters<typeof bind>[0]), null);
    assert.equal(object.children.length, 1);
    assert.deepEqual(readDrawFaults(object), []);
  });
});
