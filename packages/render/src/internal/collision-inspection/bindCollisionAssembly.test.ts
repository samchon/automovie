import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_BINDINGS } from "./ASSEMBLY_BINDINGS";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { ICollisionTopology } from "./ICollisionTopology";
import { readCollisionTopology } from "./readCollisionTopology";
import { bindCollisionAssembly } from "./bindCollisionAssembly";

describe("bindCollisionAssembly", (): void => {
  test("records each part's root-relative placement as built, in the given order", (): void => {
    const root: THREE.Group = new THREE.Group();
    root.position.set(5, 0, 0);
    const seat: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    const leg: THREE.Object3D = new THREE.Object3D();
    leg.position.set(0, -1, 0);
    root.add(seat);
    seat.add(leg);
    bindCollisionAssembly(root, [leg, seat]);
    const record: IAssemblyPart[] = root.userData[ASSEMBLY];
    assert.deepEqual(
      record.map((entry: IAssemblyPart): string => entry.uuid),
      [leg.uuid, seat.uuid],
    );
    // The root's own world translation cancels; only the parts' placement under it remains.
    assert.deepEqual(
      record.map((entry: IAssemblyPart) => entry.built),
      [new THREE.Matrix4().makeTranslation(0, -1, 0).toArray(), new THREE.Matrix4().toArray()],
    );
  });

  test("binds the members with their inverse placements, and prepares mesh topology only", (): void => {
    const root: THREE.Group = new THREE.Group();
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    mesh.position.set(0, 2, 0);
    const node: THREE.Object3D = new THREE.Object3D();
    root.add(mesh, node);
    bindCollisionAssembly(root, [mesh, node]);
    const binding = ASSEMBLY_BINDINGS.get(root);
    assert.ok(binding !== undefined);
    assert.equal(binding.record, root.userData[ASSEMBLY]);
    assert.deepEqual(
      binding.members.map((member): THREE.Object3D => member.part),
      [mesh, node],
    );
    assert.deepEqual(
      binding.members.map((member) => member.inverseBuilt.toArray()),
      [new THREE.Matrix4().makeTranslation(0, -2, 0).toArray(), new THREE.Matrix4().toArray()],
    );
    const topology: ICollisionTopology | null = readCollisionTopology(mesh.geometry);
    assert.equal(topology?.triangles.length, 36);
    assert.equal(readCollisionTopology(mesh.geometry), topology);
  });

  test("keeps an empty contact set for one part, out of the record's enumerable data", (): void => {
    const root: THREE.Group = new THREE.Group();
    const only: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    root.add(only);
    bindCollisionAssembly(root, [only]);
    const record: IAssemblyPart[] = root.userData[ASSEMBLY];
    assert.deepEqual(Reflect.get(record, ASSEMBLY_CONTACTS), new Set());
    // A JSON round trip of userData keeps the placements and drops the contacts.
    assert.deepEqual(JSON.parse(JSON.stringify(record)), record.map((entry: IAssemblyPart) => ({ ...entry })));
  });
});
