import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { AutoMovieRenderSkinnedMesh } from "./AutoMovieRenderSkinnedMesh";
import { applySampledObjectMotion } from "../../internal/skeletal-pose/applySampledObjectMotion";
import { nclose } from "@automovie/config";
import { vclose } from "@automovie/config";

/**
 * Share a mesh's current skin pose between its point, bounds and ray queries.
 *
 * Scenarios:
 *
 * 1. A joint separation of 60 degrees and one of a half turn enclose the triangle
 *    without exact admission. While an absolute morph is live, each exact-bounds
 *    consumer must be admitted, even when another consumer has already warmed
 *    the pose.
 * 2. Editing the indices in place removes the opposing joint from the
 *    envelope. Editing the weights brings the joint back without replacing
 *    either skin buffer. The live single-point blend reads a changed joint.
 * 3. Sampled weights move only the indexed morph, and picking follows the
 *    move and an out-of-order return to the earlier pose. Editing a live
 *    target in place changes the posed position.
 * 4. A sibling skin uses its own bone inverse and attachment even when it
 *    shares the geometry and bones.
 *
 */
test("shares one current skin pose between point, bounds and ray queries, following in-place edits", (): void => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const positions: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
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
  /** A sphere may be larger than the bound it states by a rounding, but never smaller. */
  function encloses(sphere: THREE.Sphere, radius: number): void {
    assert(sphere.radius >= radius && sphere.radius < 1.0001 * radius, `${sphere.radius} for ${radius}`);
  }
  let admissions: number = 0;
  function refuse(): boolean {
    ++admissions;
    return false;
  }

  rotate(-Math.PI / 3);
  const conservative: THREE.Sphere | null = mesh.readBoundingSphere(refuse);
  assert(conservative !== null);
  // The mean of two rotations 60 degrees apart is as short as the cosine of 15.
  encloses(conservative, Math.SQRT2 * (1 + 1 / AutoMovieGeometryMath.cos(Math.PI / 12)));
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
  const opposed: THREE.Sphere | null = mesh.readBoundingSphere(refuse);
  assert(opposed !== null);
  assert.equal(admissions, 0);
  // The middle of the triangle goes twice its distance from the axis, and the mean
  // of the two rotations is as long as the root of a half.
  assert(nclose(opposed.radius, Math.SQRT2 + 4, 1e-4));
  for (let i: number = 0; i < positions.count; ++i)
    assert(opposed.containsPoint(mesh.getVertexPosition(i, new THREE.Vector3())));
  mesh.computeBoundingBox();
  assert(nclose(mesh.boundingBox.min.y, -2 - (1 / 131072), 1e-6));

  geometry.morphTargetsRelative = false;
  mesh.morphTargetInfluences![0] = 1;
  mesh.computeBoundingBox();
  assert.equal(mesh.readBoundingSphere(refuse), null);
  const exact: THREE.Sphere | null = mesh.readBoundingSphere(
    (): boolean => true,
  );
  assert(exact !== null);
  // The absolute target holds every vertex at one place.
  assert(vclose(exact.center, { x: 0, y: 0, z: 4 }, 1e-6));
  assert(nclose(exact.radius, 0, 1e-4));
  assert.equal(mesh.readBoundingSphere(refuse), null);
  geometry.morphTargetsRelative = true;
  mesh.morphTargetInfluences![0] = 0;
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
  const alone: number | undefined = mesh.readBoundingSphere(refuse)?.radius;
  assert(alone !== undefined && nclose(alone, Math.SQRT2, 1e-4));
  weights.setXYZW(1, 0.5, 0.5, 0, 0);
  weights.needsUpdate = true;
  const rejoined: number | undefined = mesh.readBoundingSphere(refuse)?.radius;
  assert(rejoined !== undefined && nclose(rejoined, Math.SQRT2 + 4, 1e-4));
  assert.equal(admissions, 2);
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
  const admissionsBeforeMorph: number = admissions;
  const morphedSphere: THREE.Sphere | null = mesh.readBoundingSphere(refuse);
  assert(morphedSphere !== null);
  assert.equal(admissions, admissionsBeforeMorph);
  // Half of the slide of 16 m.
  encloses(morphedSphere, Math.SQRT2 + 8);
  assert.equal(cast(8.5, 0.5).length, 1);
  slide.setX(1, 20);
  slide.needsUpdate = true;
  assert(vclose(second(mesh), { x: 12, y: 0, z: 0 }, 1e-6));
  const editedSphere: THREE.Sphere | null = mesh.readBoundingSphere(refuse);
  assert(editedSphere !== null);
  assert.equal(admissions, admissionsBeforeMorph);
  assert(editedSphere.containsPoint(second(mesh)));
  encloses(editedSphere, Math.SQRT2 + 10);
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
});
