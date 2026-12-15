import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { buildSparseMorphLayout } from "../scene-assembly/buildSparseMorphLayout";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { createSkinPose } from "./createSkinPose";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import { HelperStretchSkeleton } from "./HelperStretchSkeleton";
import type { ISkinPose } from "./ISkinPose";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

function rigged(turn: number = 0): ISkinPose {
  const root: THREE.Bone = new THREE.Bone();
  const tip: THREE.Bone = new THREE.Bone();
  tip.position.set(0, 1, 0);
  tip.rotation.z = turn;
  const bones: THREE.Bone[] = [root, tip];
  for (const bone of bones) bone.updateMatrixWorld(true);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4));
  return createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method: "dual-quaternion",
  });
}

describe("encloseSkinPose", (): void => {
  test("writes a joint-only sphere that holds every posed vertex", (): void => {
    const pose: ISkinPose = rigged(0.3);
    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.equal(pose.enclosure, true);
    evaluateSkinPose(pose);
    for (let i: number = 0; i < pose.posed.length; i += 3)
      assert.ok(sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)));
  });

  test("writes an empty sphere for a mesh without vertices", (): void => {
    const pose: ISkinPose = rigged();
    pose.mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.isEmpty());
  });

  test("declines while a morph is live, marking the table pending, and leaves the sphere unwritten", (): void => {
    const pose: ISkinPose = rigged();
    pose.mesh.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)];
    pose.mesh.morphTargetInfluences = [0.5];
    pose.palettePending = false;
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(pose.palettePending, true);
    assert.equal(sphere.radius, 4);
  });

  test("declines weighted rotations too far apart and remembers it until the joints change", (): void => {
    const pose: ISkinPose = rigged(Math.PI * 0.9);
    const sphere: THREE.Sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(pose.enclosure, false);
    assert.equal(encloseSkinPose(pose, sphere), false);
    assert.equal(sphere.radius, 4);
  });

  test("expands the joint-only sphere conservatively for relative stock morphs without CPU vertex skinning", (): void => {
    const pose: ISkinPose = rigged(0.35);
    pose.mesh.geometry.morphTargetsRelative = true;
    const delta0: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
      [0.3, -0.4, 0, 0, 0.25, 0],
      3,
    );
    const delta1: THREE.Float32BufferAttribute = new THREE.Float32BufferAttribute(
      [0, 0, 0.2, -0.15, 0, -0.2],
      3,
    );
    pose.mesh.geometry.morphAttributes.position = [delta0, delta1];
    pose.mesh.morphTargetInfluences = [0.8, -0.5];

    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    // CPU posed buffer was not evaluated by encloseSkinPose.
    assert.equal(pose.posed.length, 0);

    // Every CPU-evaluated morphed + skinned vertex must sit strictly inside the sphere.
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Changing morph weight updates the envelope radius without re-scanning rest vertices.
    const rBefore: number = sphere.radius;
    pose.mesh.morphTargetInfluences = [1.5, -1.0];
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.radius > rBefore);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Mutating relative morph deltas and bumping attribute version updates cached radius.
    const rBeforeEdit: number = sphere.radius;
    delta0.setXYZ(0, 1.2, 0, 0);
    delta0.needsUpdate = true;
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.ok(sphere.radius > rBeforeEdit);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    // Non-finite weight safely falls back to exact evaluation.
    pose.mesh.morphTargetInfluences = [Number.NaN, 0];
    assert.equal(encloseSkinPose(pose, sphere), false);
  });

  test("expands the joint-only sphere for CSR sparse GPU morphs and skips evaluateSkinPose in readBoundingSphere", (): void => {
    const root: THREE.Bone = new THREE.Bone();
    const tip: THREE.Bone = new THREE.Bone();
    tip.position.set(0, 1, 0);
    tip.rotation.z = 0.4;
    const bones: THREE.Bone[] = [root, tip];
    for (const bone of bones) bone.updateMatrixWorld(true);

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0, 0, 0.5, 0], 3),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(
        [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
        4,
      ),
    );
    const layout: ISparseMorphLayout = buildSparseMorphLayout(
      [
        {
          name: "smile",
          indices: [0, 2],
          positions: [0.3, 0.4, 0, 0, 0.2, -0.15],
          normals: null,
        },
        {
          name: "blink",
          indices: [1],
          positions: [0, -0.25, 0.25],
          normals: null,
        },
      ],
      3,
    );
    geometry.userData.automovieMorphLayout = layout;

    const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
      geometry,
      new THREE.MeshBasicMaterial(),
      "dual-quaternion",
    );
    mesh.bind(
      new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
    );
    mesh.morphTargetInfluences = [0.75, -0.6];

    let askedExact: boolean = false;
    const sphere: THREE.Sphere | null = mesh.readBoundingSphere((): boolean => {
      askedExact = true;
      return false;
    });
    assert.ok(sphere !== null);
    assert.equal(askedExact, false);

    // Every exact posed vertex must lie inside the conservative culling sphere.
    const pt: THREE.Vector3 = new THREE.Vector3();
    for (let v: number = 0; v < 3; ++v) {
      mesh.getVertexPosition(v, pt);
      assert.ok(sphere.containsPoint(pt));
    }

    // Editing sparse posEntries in place and bumping layout.version refreshes the bound.
    const prevRadius: number = sphere.radius;
    layout.posEntries[0] = 1.5;
    layout.version += 1;
    mesh.invalidatePose();
    const updated: THREE.Sphere | null = mesh.readBoundingSphere((): boolean => {
      askedExact = true;
      return false;
    });
    assert.ok(updated !== null);
    assert.equal(askedExact, false);
    assert.ok(updated.radius > prevRadius);
    for (let v: number = 0; v < 3; ++v) {
      mesh.getVertexPosition(v, pt);
      assert.ok(updated.containsPoint(pt));
    }

    layout.dispose();
    geometry.dispose();
  });

  test("refreshes exact vertex position, bounding box, and raycast when active sparse weight flips sign at fixed magnitude", (): void => {
    const root: THREE.Bone = new THREE.Bone();
    root.updateMatrixWorld(true);
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    // Single triangle in the z = 0 plane shifted rigidly in +Y / -Y by target 0.
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-0.5, 0, 0, 0.5, 0, 0, 0, 0.5, 0],
        3,
      ),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute(
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        4,
      ),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        4,
      ),
    );
    const layout: ISparseMorphLayout = buildSparseMorphLayout(
      [
        {
          name: "lift",
          indices: [0, 1, 2],
          positions: [0, 2, 0, 0, 2, 0, 0, 2, 0],
          normals: null,
        },
      ],
      3,
    );
    geometry.userData.automovieMorphLayout = layout;

    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
    });
    const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
      geometry,
      material,
      "dual-quaternion",
    );
    mesh.bind(new THREE.Skeleton([root], [new THREE.Matrix4()]));
    mesh.updateMatrixWorld(true);

    // Query with +0.75: triangle sits at y in [1.5, 2.0].
    mesh.morphTargetInfluences = [0.75];
    let askedExact: boolean = false;
    const spherePos: THREE.Sphere | null = mesh.readBoundingSphere(
      (): boolean => {
        askedExact = true;
        return false;
      },
    );
    assert.ok(spherePos !== null);
    assert.equal(askedExact, false);

    const ptPos: THREE.Vector3 = mesh.getVertexPosition(0, new THREE.Vector3());
    assert.ok(Math.abs(ptPos.y - 1.5) < 1e-6);
    mesh.computeBoundingBox();
    assert.ok(mesh.boundingBox !== null);
    assert.ok(Math.abs(mesh.boundingBox.min.y - 1.5) < 1e-3);
    assert.ok(Math.abs(mesh.boundingBox.max.y - 2.0) < 1e-3);

    const rayPos: THREE.Raycaster = new THREE.Raycaster(
      new THREE.Vector3(0, 1.65, 2),
      new THREE.Vector3(0, 0, -1),
    );
    const rayNeg: THREE.Raycaster = new THREE.Raycaster(
      new THREE.Vector3(0, -1.35, 2),
      new THREE.Vector3(0, 0, -1),
    );
    const hitsPosBefore: THREE.Intersection[] = [];
    mesh.raycast(rayPos, hitsPosBefore);
    assert.equal(hitsPosBefore.length, 1);
    const hitsNegBefore: THREE.Intersection[] = [];
    mesh.raycast(rayNeg, hitsNegBefore);
    assert.equal(hitsNegBefore.length, 0);

    // Flip sign to -0.75 at identical magnitude: conservative sphere radius is
    // unchanged, yet exact vertex position, box, and raycast must all refresh.
    mesh.morphTargetInfluences = [-0.75];
    mesh.invalidatePose();
    const sphereNeg: THREE.Sphere | null = mesh.readBoundingSphere(
      (): boolean => {
        askedExact = true;
        return false;
      },
    );
    assert.ok(sphereNeg !== null);
    assert.equal(askedExact, false);
    assert.equal(Object.is(sphereNeg.radius, spherePos.radius), true);

    const ptNeg: THREE.Vector3 = mesh.getVertexPosition(0, new THREE.Vector3());
    assert.ok(Math.abs(ptNeg.y - -1.5) < 1e-6);
    mesh.computeBoundingBox();
    assert.ok(Math.abs(mesh.boundingBox.min.y - -1.5) < 1e-3);
    assert.ok(Math.abs(mesh.boundingBox.max.y - -1.0) < 1e-3);

    const hitsPosAfter: THREE.Intersection[] = [];
    mesh.raycast(rayPos, hitsPosAfter);
    assert.equal(hitsPosAfter.length, 0);
    const hitsNegAfter: THREE.Intersection[] = [];
    mesh.raycast(rayNeg, hitsNegAfter);
    assert.equal(hitsNegAfter.length, 1);

    layout.dispose();
    geometry.dispose();
    material.dispose();
  });

  test("falls back safely when a relative or sparse morph delta is non-finite", (): void => {
    const pose: ISkinPose = rigged(0.2);
    pose.mesh.geometry.morphTargetsRelative = true;
    pose.mesh.geometry.morphAttributes.position = [
      new THREE.Float32BufferAttribute([Number.NaN, 0, 0, 0, 0, 0], 3),
    ];
    pose.mesh.morphTargetInfluences = [0.5];
    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), false);
  });

  test("scales conservative morph margin through non-rigid linear joint scaling", (): void => {
    const root: THREE.Bone = new THREE.Bone();
    const tip: THREE.Bone = new THREE.Bone();
    tip.position.set(0, 1, 0);
    tip.scale.set(1.6, 0.75, 1.3);
    tip.rotation.z = 0.45;
    const bones: THREE.Bone[] = [root, tip];
    for (const bone of bones) bone.updateMatrixWorld(true);

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([1, 0, 0, -1, 0.2, 0.3], 3),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    const layout: ISparseMorphLayout = buildSparseMorphLayout(
      [
        {
          name: "stretchDelta",
          indices: [0, 1],
          positions: [0.25, -0.35, 0.1, -0.4, 0.3, -0.2],
          normals: null,
        },
      ],
      2,
    );
    geometry.userData.automovieMorphLayout = layout;

    const pose: ISkinPose = createSkinPose({
      geometry,
      skeleton: new THREE.Skeleton(bones, [
        new THREE.Matrix4(),
        new THREE.Matrix4(),
      ]),
      morphTargetInfluences: [-0.9],
      bindMatrix: new THREE.Matrix4(),
      bindMatrixInverse: new THREE.Matrix4(),
      method: "linear",
    });
    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.equal(pose.posed.length, 0);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    layout.dispose();
    geometry.dispose();
  });

  test("contains dual-quaternion helper-stretched vertices with active sparse morphs", (): void => {
    const root: THREE.Bone = new THREE.Bone();
    const helper: THREE.Bone = new THREE.Bone();
    helper.position.set(0, 1, 0);
    helper.rotation.z = 0.35;
    const stretchNode: THREE.Object3D = new THREE.Object3D();
    stretchNode.scale.set(1.45, 0.85, 1.25);
    helper.add(stretchNode);
    const bones: THREE.Bone[] = [root, helper];
    for (const bone of bones) bone.updateMatrixWorld(true);

    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([1, 0.2, -0.1, -0.8, 1.1, 0.3], 3),
    );
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    const layout: ISparseMorphLayout = buildSparseMorphLayout(
      [
        {
          name: "bulge",
          indices: [0, 1],
          positions: [0.2, 0.15, -0.1, -0.3, 0.25, 0.2],
          normals: null,
        },
      ],
      2,
    );
    geometry.userData.automovieMorphLayout = layout;

    const skeleton: HelperStretchSkeleton = new HelperStretchSkeleton(
      bones,
      [null, stretchNode],
      [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, -1, 0)],
    );
    const pose: ISkinPose = createSkinPose({
      geometry,
      skeleton,
      morphTargetInfluences: [0.85],
      bindMatrix: new THREE.Matrix4(),
      bindMatrixInverse: new THREE.Matrix4(),
      method: "dual-quaternion",
    });
    const sphere: THREE.Sphere = new THREE.Sphere();
    assert.equal(encloseSkinPose(pose, sphere), true);
    assert.equal(pose.posed.length, 0);
    evaluateSkinPose(pose, true);
    for (let i: number = 0; i < pose.posed.length; i += 3) {
      assert.ok(
        sphere.containsPoint(new THREE.Vector3().fromArray(pose.posed, i)),
      );
    }

    layout.dispose();
    geometry.dispose();
  });

  test("matches Float32 accessor rest-sphere, morph bound, and raycast for Float16BufferAttribute geometry", (): void => {
    const buildMesh = (
      useHalfFloat: boolean,
    ): {
      readonly mesh: PosedSkinnedMesh;
      readonly geometry: THREE.BufferGeometry;
    } => {
      const root: THREE.Bone = new THREE.Bone();
      const tip: THREE.Bone = new THREE.Bone();
      tip.position.set(0, 0.5, 0);
      tip.rotation.z = 0.25;
      const bones: THREE.Bone[] = [root, tip];
      for (const bone of bones) bone.updateMatrixWorld(true);

      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      if (useHalfFloat) {
        const halfPosition: THREE.Float16BufferAttribute =
          new THREE.Float16BufferAttribute(new Uint16Array(9), 3);
        halfPosition.setXYZ(0, 1, 0, 0);
        halfPosition.setXYZ(1, 1, 1, 0);
        halfPosition.setXYZ(2, 1, 0, 1);
        geometry.setAttribute("position", halfPosition);

        const halfMorph: THREE.Float16BufferAttribute =
          new THREE.Float16BufferAttribute(new Uint16Array(9), 3);
        halfMorph.setXYZ(0, 0.25, 0, 0);
        halfMorph.setXYZ(1, 0.25, 0, 0);
        halfMorph.setXYZ(2, 0.25, 0, 0);
        geometry.morphAttributes.position = [halfMorph];
      } else {
        geometry.setAttribute(
          "position",
          new THREE.Float32BufferAttribute([1, 0, 0, 1, 1, 0, 1, 0, 1], 3),
        );
        geometry.morphAttributes.position = [
          new THREE.Float32BufferAttribute(
            [0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0],
            3,
          ),
        ];
      }
      geometry.morphTargetsRelative = true;
      geometry.setAttribute(
        "skinIndex",
        new THREE.Uint16BufferAttribute(
          [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
          4,
        ),
      );
      geometry.setAttribute(
        "skinWeight",
        new THREE.Float32BufferAttribute(
          [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
          4,
        ),
      );

      const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
      });
      const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
        geometry,
        material,
        "dual-quaternion",
      );
      mesh.bind(
        new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
        new THREE.Matrix4(),
      );
      mesh.morphTargetInfluences = [0.5];
      mesh.updateMatrixWorld(true);
      return { mesh, geometry };
    };

    const half: {
      readonly mesh: PosedSkinnedMesh;
      readonly geometry: THREE.BufferGeometry;
    } = buildMesh(true);
    const float32: {
      readonly mesh: PosedSkinnedMesh;
      readonly geometry: THREE.BufferGeometry;
    } = buildMesh(false);

    try {
      const halfSphere: THREE.Sphere | null = half.mesh.readBoundingSphere();
      const floatSphere: THREE.Sphere | null =
        float32.mesh.readBoundingSphere();
      assert.ok(halfSphere !== null);
      assert.ok(floatSphere !== null);
      assert.ok(halfSphere.center.distanceTo(floatSphere.center) < 1e-12);
      assert.ok(Math.abs(halfSphere.radius - floatSphere.radius) < 1e-12);
      assert.ok(halfSphere.radius < 10);

      for (let i: number = 0; i < 3; ++i) {
        const hp: THREE.Vector3 = half.mesh.getVertexPosition(
          i,
          new THREE.Vector3(),
        );
        const fp: THREE.Vector3 = float32.mesh.getVertexPosition(
          i,
          new THREE.Vector3(),
        );
        assert.ok(hp.distanceTo(fp) < 1e-6);
      }

      // Compute the exact triangle centroid from Float32 and cast a ray along -X
      // through the posed card at x ≈ 1; Float16 must hit at the identical point.
      const v0: THREE.Vector3 = float32.mesh.getVertexPosition(
        0,
        new THREE.Vector3(),
      );
      const v1: THREE.Vector3 = float32.mesh.getVertexPosition(
        1,
        new THREE.Vector3(),
      );
      const v2: THREE.Vector3 = float32.mesh.getVertexPosition(
        2,
        new THREE.Vector3(),
      );
      const centroid: THREE.Vector3 = new THREE.Vector3()
        .add(v0)
        .add(v1)
        .add(v2)
        .multiplyScalar(1 / 3);
      const rayOrigin: THREE.Vector3 = centroid
        .clone()
        .add(new THREE.Vector3(2, 0, 0));
      const raycaster: THREE.Raycaster = new THREE.Raycaster(
        rayOrigin,
        new THREE.Vector3(-1, 0, 0),
      );
      const halfHits: THREE.Intersection[] = [];
      const floatHits: THREE.Intersection[] = [];
      half.mesh.raycast(raycaster, halfHits);
      float32.mesh.raycast(raycaster, floatHits);
      assert.equal(halfHits.length, 1);
      assert.equal(floatHits.length, 1);
      assert.ok(halfHits[0]!.point.distanceTo(floatHits[0]!.point) < 1e-6);
    } finally {
      (half.mesh.material as THREE.Material).dispose();
      (float32.mesh.material as THREE.Material).dispose();
      half.geometry.dispose();
      float32.geometry.dispose();
    }
  });

  test("encloseSkinPose scans rest positions once across repeated pose/morph frames, scales O(1) in vertices per frame, isolates unrelated meshes, and rescans once on rest mutation", (): void => {
    class CountingPositionAttribute extends THREE.BufferAttribute {
      public getXCalls: number = 0;

      public constructor(values: Float32Array) {
        super(values, 3);
      }

      public override getX(index: number): number {
        this.getXCalls += 1;
        return super.getX(index);
      }
    }

    const buildCountedMesh = (
      vertexCount: number,
    ): {
      readonly mesh: PosedSkinnedMesh;
      readonly position: CountingPositionAttribute;
      readonly tip: THREE.Bone;
      readonly geometry: THREE.BufferGeometry;
      readonly layout: ISparseMorphLayout;
    } => {
      const root: THREE.Bone = new THREE.Bone();
      const tip: THREE.Bone = new THREE.Bone();
      tip.position.set(0, 1, 0);
      const bones: THREE.Bone[] = [root, tip];
      for (const bone of bones) bone.updateMatrixWorld(true);

      const posData: Float32Array = new Float32Array(vertexCount * 3);
      const skinIdx: Uint16Array = new Uint16Array(vertexCount * 4);
      const skinWgt: Float32Array = new Float32Array(vertexCount * 4);
      for (let v: number = 0; v < vertexCount; ++v) {
        const angle: number = (2 * Math.PI * v) / vertexCount;
        posData[3 * v] = 0.25 * Math.cos(angle);
        posData[3 * v + 1] = v / vertexCount;
        posData[3 * v + 2] = 0.25 * Math.sin(angle);
        skinIdx[4 * v] = v < vertexCount / 2 ? 0 : 1;
        skinWgt[4 * v] = 1;
      }
      const position: CountingPositionAttribute =
        new CountingPositionAttribute(posData);
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", position);
      geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIdx, 4));
      geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWgt, 4));

      const layout: ISparseMorphLayout = buildSparseMorphLayout(
        [
          {
            name: "smile",
            indices: [0, 1, 2],
            positions: [0.02, 0.01, 0, -0.02, 0.01, 0, 0, 0.03, 0.01],
            normals: null,
          },
          {
            name: "jawOpen",
            indices: [3, 4],
            positions: [0, -0.04, 0.01, 0, -0.03, 0.01],
            normals: null,
          },
        ],
        vertexCount,
      );
      geometry.userData.automovieMorphLayout = layout;

      const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
        geometry,
        new THREE.MeshBasicMaterial(),
        "linear",
      );
      mesh.bind(
        new THREE.Skeleton(bones, [new THREE.Matrix4(), new THREE.Matrix4()]),
        new THREE.Matrix4(),
      );
      mesh.morphTargetInfluences = [0.2, 0.1];
      mesh.updateMatrixWorld(true);
      return { mesh, position, tip, geometry, layout };
    };

    const small = buildCountedMesh(16);
    const large = buildCountedMesh(256);
    try {
      let smallExactCalls: number = 0;
      let largeExactCalls: number = 0;

      // 30 consecutive pose + active sparse morph frames on both small (V=16) and large (V=256) meshes.
      for (let frame: number = 0; frame < 30; ++frame) {
        const t: number = frame / 29;
        small.tip.rotation.z = 0.1 + 0.5 * t;
        small.tip.updateMatrixWorld(true);
        small.mesh.morphTargetInfluences![0] = 0.2 + 0.6 * t;
        small.mesh.morphTargetInfluences![1] = 0.1 + 0.4 * t;
        small.mesh.invalidatePose();
        const sSphere: THREE.Sphere | null = small.mesh.readBoundingSphere(
          (): boolean => {
            smallExactCalls += 1;
            return true;
          },
        );
        assert.ok(sSphere !== null);

        large.tip.rotation.z = 0.1 + 0.5 * t;
        large.tip.updateMatrixWorld(true);
        large.mesh.morphTargetInfluences![0] = 0.2 + 0.6 * t;
        large.mesh.morphTargetInfluences![1] = 0.1 + 0.4 * t;
        large.mesh.invalidatePose();
        const lSphere: THREE.Sphere | null = large.mesh.readBoundingSphere(
          (): boolean => {
            largeExactCalls += 1;
            return true;
          },
        );
        assert.ok(lSphere !== null);
      }

      // Zero per-vertex CPU skinning fallbacks across all 30 frames on both meshes.
      assert.equal(smallExactCalls, 0);
      assert.equal(largeExactCalls, 0);
      // Rest-sphere scanned exactly once (2 passes over V: AABB + max radius),
      // completely independent of frame count (0 vertex reads on frames 1..29).
      assert.equal(small.position.getXCalls, 2 * 16);
      assert.equal(large.position.getXCalls, 2 * 256);

      // Unrelated mesh activity on `large` causes 0 reads on `small`.
      const smallReadsBefore: number = small.position.getXCalls;
      large.position.needsUpdate = true;
      large.mesh.invalidatePose();
      assert.ok(large.mesh.readBoundingSphere() !== null);
      assert.equal(large.position.getXCalls, 4 * 256);
      assert.equal(small.position.getXCalls, smallReadsBefore);

      // Mutating rest geometry on `small` rescans exactly once, then returns to 0 on repeat.
      small.position.needsUpdate = true;
      small.mesh.invalidatePose();
      assert.ok(small.mesh.readBoundingSphere() !== null);
      assert.equal(small.position.getXCalls, 4 * 16);
      small.tip.rotation.z = 0.4;
      small.tip.updateMatrixWorld(true);
      small.mesh.invalidatePose();
      assert.ok(small.mesh.readBoundingSphere() !== null);
      assert.equal(small.position.getXCalls, 4 * 16);

      // Relative stock morph displacement bound caches per-target radii across
      // repeated weight changes and rescans exactly once on attribute version bump.
      const morphDataA: Float32Array = new Float32Array(16 * 3);
      morphDataA[0] = 0.05;
      const morphDataB: Float32Array = new Float32Array(16 * 3);
      morphDataB[3] = 0.08;
      const morphAttrA: CountingPositionAttribute =
        new CountingPositionAttribute(morphDataA);
      const morphAttrB: CountingPositionAttribute =
        new CountingPositionAttribute(morphDataB);
      const stockGeom: THREE.BufferGeometry = new THREE.BufferGeometry();
      stockGeom.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3),
      );
      stockGeom.setAttribute(
        "skinIndex",
        new THREE.Uint16BufferAttribute(new Uint16Array(16 * 4), 4),
      );
      const stockWgt: Float32Array = new Float32Array(16 * 4);
      for (let v: number = 0; v < 16; ++v) stockWgt[4 * v] = 1;
      stockGeom.setAttribute(
        "skinWeight",
        new THREE.Float32BufferAttribute(stockWgt, 4),
      );
      stockGeom.morphTargetsRelative = true;
      stockGeom.morphAttributes.position = [morphAttrA, morphAttrB];
      const stockRoot: THREE.Bone = new THREE.Bone();
      stockRoot.updateMatrixWorld(true);
      const stockMesh: PosedSkinnedMesh = new PosedSkinnedMesh(
        stockGeom,
        new THREE.MeshBasicMaterial(),
        "linear",
      );
      stockMesh.bind(
        new THREE.Skeleton([stockRoot], [new THREE.Matrix4()]),
        new THREE.Matrix4(),
      );
      stockMesh.morphTargetInfluences = [0.25, 0];
      stockMesh.updateMatrixWorld(true);
      try {
        // Active target A scanned once (16 vertices); inactive target B untouched (0 reads).
        assert.ok(stockMesh.readBoundingSphere() !== null);
        assert.equal(morphAttrA.getXCalls, 16);
        assert.equal(morphAttrB.getXCalls, 0);

        // 20 repeated frames changing A's weight perform 0 extra reads on A or B.
        for (let f: number = 0; f < 20; ++f) {
          stockMesh.morphTargetInfluences[0] = 0.1 + 0.04 * f;
          stockMesh.invalidatePose();
          assert.ok(stockMesh.readBoundingSphere() !== null);
        }
        assert.equal(morphAttrA.getXCalls, 16);
        assert.equal(morphAttrB.getXCalls, 0);

        // Activating unrelated target B scans B once without rescanning A.
        stockMesh.morphTargetInfluences[1] = 0.5;
        stockMesh.invalidatePose();
        assert.ok(stockMesh.readBoundingSphere() !== null);
        assert.equal(morphAttrA.getXCalls, 16);
        assert.equal(morphAttrB.getXCalls, 16);

        // Bumping A's version triggers exact 1 rescan on A and 0 on B.
        morphAttrA.needsUpdate = true;
        stockMesh.invalidatePose();
        assert.ok(stockMesh.readBoundingSphere() !== null);
        assert.equal(morphAttrA.getXCalls, 32);
        assert.equal(morphAttrB.getXCalls, 16);
      } finally {
        (stockMesh.material as THREE.Material).dispose();
        stockGeom.dispose();
      }
    } finally {
      (small.mesh.material as THREE.Material).dispose();
      (large.mesh.material as THREE.Material).dispose();
      small.layout.dispose();
      large.layout.dispose();
      small.geometry.dispose();
      large.geometry.dispose();
    }
  });
});
