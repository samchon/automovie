import assert from "node:assert/strict";
import * as THREE from "three";

import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { applySampledObjectMotion } from "./applySampledObjectMotion";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Share a mesh's current skin pose between its point, bounds and ray queries.
 *
 * Scenarios:
 *
 * 1. A 60-degree joint separation encloses the triangle without exact
 *    admission. At a half turn, each exact-bounds consumer must be admitted,
 *    even when another consumer has already warmed the pose.
 * 2. Editing the indices in place removes the opposing joint from the
 *    envelope. Editing the weights brings the joint back without replacing
 *    either skin buffer. The live single-point blend reads a changed joint.
 * 3. Sampled weights move only the indexed morph, and picking follows the
 *    move and an out-of-order return to the earlier pose. Editing a live
 *    target in place changes the posed position.
 * 4. A sibling skin uses its own bone inverse and attachment even when it
 *    shares the geometry and bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both sphere paths, independent admission, in-place skin edits, indexed morph seeks and sibling attachments.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the skinned mesh's bounds, current transforms and Three raycast on an indexed triangle after writing native matrices, attributes and sampled morph weights. Counts position reads across refused exact bounds using a typed attribute.
 * @evidence contracts/development/testing.md#independent-expectations An equal blend of identity and a planar rotation rotates by half the angle. The rest centre is (1,1) with radius sqrt(2), and a 60-degree separation moves that centre by sqrt(2). A single weighted joint restores the rest triangle, while an indexed relative morph shifts it by its delta times its influence.
 */
export function test_render_scene_skinned_pose_inputs(): void {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const positions: PositionReads = new PositionReads(
    [0, 0, 0, 2, 0, 0, 0, 2, 0],
    3,
  );
  const indices: THREE.Uint16BufferAttribute = new THREE.Uint16BufferAttribute(
    [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    4,
  );
  const weights: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
    [0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
    4,
  );
  const slide: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
    [16, 0, 0, 16, 0, 0, 16, 0, 0],
    3,
  );
  geometry.setAttribute("position", positions);
  geometry.setAttribute("skinIndex", indices);
  geometry.setAttribute("skinWeight", weights);
  geometry.setIndex([0, 1, 2]);
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [
    new THREE.Float32BufferAttribute([0, 0, 4, 0, 0, 4, 0, 0, 4], 3),
    slide,
  ];
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const mesh: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(
    geometry,
    material,
    "dual-quaternion",
  );
  const root: THREE.Group = new THREE.Group();
  const still: THREE.Bone = new THREE.Bone();
  const turn: THREE.Bone = new THREE.Bone();
  root.add(mesh, still, turn);
  mesh.bind(new THREE.Skeleton([still, turn]), new THREE.Matrix4());
  function rotate(radians: number): void {
    turn.rotation.z = radians;
    root.updateMatrixWorld(true);
  }
  function cast(x: number, y: number): THREE.Intersection[] {
    return new THREE.Raycaster(
      new THREE.Vector3(x, y, 1),
      new THREE.Vector3(0, 0, -1),
    ).intersectObject(mesh, false);
  }
  function second(skin: AutoMovieRenderSkinnedMesh): THREE.Vector3 {
    return skin.getVertexPosition(1, new THREE.Vector3());
  }
  let admissions: number = 0;
  function refuse(): boolean {
    ++admissions;
    return false;
  }

  rotate(-Math.PI / 3);
  const conservative: THREE.Sphere | null = mesh.readBoundingSphere(refuse);
  const radius: number = Math.SQRT2 * (1 + 1 / Math.cos(Math.PI / 6));
  assert(conservative !== null);
  assert(
    nclose(
      conservative.radius,
      radius + (Math.SQRT2 + radius) * 2 ** -18,
      1e-12,
    ),
  );
  assert.equal(admissions, 0);
  mesh.computeBoundingBox();
  rotate(-Math.PI);
  assert(
    vclose(
      mesh.applyBoneTransform(1, new THREE.Vector3(2, 0, 0)),
      { x: 0, y: -2, z: 0 },
      1e-6,
    ),
  );
  positions.needsUpdate = true;
  positions.reads = 0;
  assert.equal(mesh.readBoundingSphere(refuse), null);
  assert.equal(
    positions.reads,
    0,
    "refused opposing rotations did not scan the rest vertices",
  );
  mesh.computeBoundingBox();
  assert(nclose(mesh.boundingBox.min.y, -2 - 2 ** -17, 1e-6));
  const exact: THREE.Sphere | null = mesh.readBoundingSphere(
    (): boolean => true,
  );
  assert(exact !== null);
  assert(vclose(exact.center, { x: 1, y: -1, z: 0 }, 1e-6));
  assert(nclose(exact.radius, Math.SQRT2 + 2 ** -17, 1e-6));
  assert.equal(mesh.readBoundingSphere(refuse), null);
  assert.equal(admissions, 2);
  assert.equal(cast(0.5, -0.5).length, 1);

  for (let i: number = 0; i < positions.count; ++i) indices.setY(i, 0);
  indices.needsUpdate = true;
  assert(mesh.readBoundingSphere(refuse) !== null);
  assert.equal(admissions, 2);
  assert(vclose(second(mesh), { x: 2, y: 0, z: 0 }, 1e-6));
  for (let i: number = 0; i < positions.count; ++i) {
    indices.setY(i, 1);
    weights.setXYZW(i, 1, 0, 0, 0);
  }
  indices.needsUpdate = true;
  weights.needsUpdate = true;
  assert(mesh.readBoundingSphere(refuse) !== null);
  weights.setXYZW(1, 0.5, 0.5, 0, 0);
  weights.needsUpdate = true;
  assert.equal(mesh.readBoundingSphere(refuse), null);
  assert(vclose(second(mesh), { x: 0, y: -2, z: 0 }, 1e-6));

  rotate(0);
  function morph(weight: number): void {
    applySampledObjectMotion(
      [
        {
          channel: { kind: "node", node: "mesh", path: "weights" },
          value: [0, weight],
        },
      ],
      (): THREE.Object3D => mesh,
    );
  }
  assert.equal(cast(0.5, 0.5).length, 1);
  morph(0.5);
  assert.equal(mesh.boundingSphere, null);
  assert.equal(mesh.boundingBox, null);
  assert.equal(mesh.readBoundingSphere(refuse), null);
  assert.equal(cast(8.5, 0.5).length, 1);
  slide.setX(1, 20);
  slide.needsUpdate = true;
  assert(vclose(second(mesh), { x: 12, y: 0, z: 0 }, 1e-6));
  morph(0);
  assert.equal(cast(8.5, 0.5).length, 0);
  assert.equal(cast(0.5, 0.5).length, 1);

  const sibling: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(
    geometry,
    material,
    "dual-quaternion",
  );
  root.add(sibling);
  sibling.bind(
    new THREE.Skeleton(
      [still, turn],
      [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(4, 0, 0)],
    ),
    new THREE.Matrix4(),
  );
  sibling.computeBoundingBox();
  assert(vclose(second(sibling), { x: 4, y: 0, z: 0 }, 1e-6));
  sibling.position.x = 5;
  root.updateMatrixWorld(true);
  sibling.computeBoundingBox();
  assert(vclose(second(sibling), { x: -1, y: 0, z: 0 }, 1e-6));
  assert(vclose(second(mesh), { x: 2, y: 0, z: 0 }, 1e-6));
}

class PositionReads extends THREE.Float32BufferAttribute {
  public reads: number = 0;

  public override getX(index: number): number {
    ++this.reads;
    return super.getX(index);
  }
}
