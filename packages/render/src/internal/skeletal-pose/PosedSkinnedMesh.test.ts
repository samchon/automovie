import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { INullableSkinnedBounds } from "./INullableSkinnedBounds";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/** Counts the vertices that a bound reads, which only a pose of the vertices needs again. */
class CountedPosition extends THREE.InterleavedBufferAttribute {
  public reads: number = 0;

  public override getX(index: number): number {
    ++this.reads;
    return super.getX(index);
  }
}

interface IStanding {
  mesh: PosedSkinnedMesh;
  position: CountedPosition;
  bone: THREE.Bone;
  /** Holds the mesh and its bone, as the object of an actor does. */
  group: THREE.Group;
}

/** Two vertices 1 m to either side of one bone, bound at the origin of the world. */
function standing(
  method: PosedSkinnedMesh["method"],
  material: THREE.Material | THREE.Material[] = new THREE.MeshBasicMaterial(),
): IStanding {
  const position: CountedPosition = new CountedPosition(
    new THREE.InterleavedBuffer(new Float32Array([1, 0, 0, 0, -1, 0, 0, 0]), 4),
    3,
    0,
  );
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(geometry, material, method);
  const bone: THREE.Bone = new THREE.Bone();
  const group: THREE.Group = new THREE.Group();
  group.add(mesh, bone);
  group.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([bone]));
  return { mesh, position, bone, group };
}

/** Move an actor as a whole and update the scene, without telling the skin of a new pose. */
function carry(group: THREE.Group, metres: number): void {
  group.position.x = metres;
  group.updateMatrixWorld(true);
}

/** Whether the mesh holds a box and a sphere. */
function held({ boundingBox, boundingSphere }: INullableSkinnedBounds): [boolean, boolean] {
  return [boundingBox !== null, boundingSphere !== null];
}

describe("PosedSkinnedMesh bounds in the world", (): void => {
  test("drops both bounds once the mesh moves with its bones, and poses no vertex again", (): void => {
    for (const method of ["linear", "dual-quaternion"] as const) {
      const { mesh, position, group }: IStanding = standing(method);
      // Nothing is held yet, so a world update has nothing to drop and makes nothing.
      group.updateMatrixWorld(true);
      assert.deepEqual(held(mesh), [false, false]);

      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      const sphere: THREE.Sphere = mesh.boundingSphere;
      const [near, low, reads]: [number, number, number] = [sphere.radius, mesh.boundingBox.min.x, position.reads];
      for (let i: number = 0; i < 4; ++i) group.updateMatrixWorld(true);
      assert.equal(mesh.boundingSphere, sphere, method);
      assert.deepEqual(held(mesh), [true, true]);

      carry(group, 1024);
      assert.deepEqual(held(mesh), [false, false], method);
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      assert.equal(mesh.boundingSphere.center.length(), 0);
      // The joint and the way back both hold the 1024 m, so each rounds by at least one step of it.
      const step: number = 1024 / 8388608;
      assert.ok(mesh.boundingSphere.radius > near + 2 * step, method);
      assert.ok(mesh.boundingBox.min.x < low - 2 * step, method);

      // A skin that had no bounds before it came here has the same ones.
      const fresh: IStanding = standing(method);
      carry(fresh.group, 1024);
      fresh.mesh.computeBoundingBox();
      fresh.mesh.computeBoundingSphere();
      assert.equal(mesh.boundingSphere.radius, fresh.mesh.boundingSphere.radius);
      assert.deepEqual(mesh.boundingBox, fresh.mesh.boundingBox);

      carry(group, 0);
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      assert.deepEqual([mesh.boundingSphere.radius, mesh.boundingBox.min.x], [near, low]);
      assert.equal(position.reads, reads, method);
    }
  });

  test("keeps a moved skin in view where only the padding of its new place reaches", (): void => {
    for (const method of ["linear", "dual-quaternion"] as const) {
      const { mesh, group }: IStanding = standing(method);
      mesh.computeBoundingSphere();
      // The skin ends 1 mm before the plane x = 1025.001. The padding of the origin is far below
      // that, and at 1024 m it is about 3.7 mm for a linear blend and more for the other.
      assert.ok(mesh.boundingSphere.radius < 1.001);
      const frustum: THREE.Frustum = new THREE.Frustum();
      for (const plane of frustum.planes) plane.set(new THREE.Vector3(1, 0, 0), -1025.001);
      carry(group, 1024);
      assert.equal(frustum.intersectsObject(mesh), true, method);
    }
  });

  test("has no bound for the picture where a material draws below highp", (): void => {
    const [plain, low]: [THREE.Material, THREE.Material] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    low.precision = "mediump";
    const cases: [THREE.Material | THREE.Material[], boolean][] = [[plain, true], [low, false], [[plain, low], false]];
    for (const [material, decided] of cases) {
      const { mesh }: IStanding = standing("linear", material);
      mesh.computeBoundingSphere();
      assert.equal(mesh.decides("picture"), decided);
      assert.equal(mesh.decides("body"), true);
      assert.equal(Number.isFinite(mesh.boundingSphere.radius), decided);
    }
    low.precision = "highp";
    assert.equal(standing("linear", low).mesh.decides("picture"), true);
  });
});
