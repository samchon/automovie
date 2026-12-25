import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import { areLocalRigidSurfacesSeparated } from "./areLocalRigidSurfacesSeparated";
import { isRigidPairSeparatedOverSpan } from "./isRigidPairSeparatedOverSpan";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";

function rigidSnapshot(
  geometry: THREE.BufferGeometry,
  world: THREE.Matrix4,
): ICollisionPartSurface {
  return prepareRigidCollisionSurface(
    { posedVertices: Number.MAX_SAFE_INTEGER },
    readCollisionTopology(geometry)!,
    world.clone(),
  );
}

describe("isRigidPairSeparatedOverSpan", (): void => {
  test("prunes rigidly co-moving parts even under large shared translation and rotation", (): void => {
    const head = new THREE.SphereGeometry(0.12, 16, 12);
    const pupil = new THREE.SphereGeometry(0.005, 8, 6);
    try {
      const mA0 = new THREE.Matrix4().makeTranslation(0, 1.7, 0);
      const mB0 = new THREE.Matrix4().makeTranslation(0, 1.7, 0.13);
      const step = new THREE.Matrix4()
        .makeTranslation(1.2, 0.1, -0.8)
        .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 3));
      const mA1 = step.clone().multiply(mA0);
      const mB1 = step.clone().multiply(mB0);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(head, mA0),
          rigidSnapshot(head, mA1),
          rigidSnapshot(pupil, mB0),
          rigidSnapshot(pupil, mB1),
          false,
        ),
        true,
      );
    } finally {
      head.dispose();
      pupil.dispose();
    }
  });

  test("never prunes a fast thin mover tunneling through a stationary obstacle", (): void => {
    const wall = new THREE.BoxGeometry(0.1, 1, 1);
    const bullet = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    try {
      const w0 = new THREE.Matrix4();
      const b0 = new THREE.Matrix4().makeTranslation(-1, 0, 0);
      const b1 = new THREE.Matrix4().makeTranslation(1, 0, 0);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(wall, w0),
          rigidSnapshot(wall, w0),
          rigidSnapshot(bullet, b0),
          rigidSnapshot(bullet, b1),
          true,
        ),
        false,
      );
    } finally {
      wall.dispose();
      bullet.dispose();
    }
  });

  test("never prunes a rotating rod whose tip sweeps into an adjacent obstacle", (): void => {
    const rod = new THREE.BoxGeometry(2.0, 0.05, 0.05);
    const post = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    try {
      // Rod rotates 90 deg in XZ around origin: tip sweeps through (0, 0, -1).
      const r0 = new THREE.Matrix4();
      const r1 = new THREE.Matrix4().makeRotationY(Math.PI / 2);
      const p0 = new THREE.Matrix4().makeTranslation(0.65, 0, -0.65);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(rod, r0),
          rigidSnapshot(rod, r1),
          rigidSnapshot(post, p0),
          rigidSnapshot(post, p0),
          true,
        ),
        false,
      );
    } finally {
      rod.dispose();
      post.dispose();
    }
  });

  test("prunes curved non-colliding spheres via Tier-2 dual-BVH conservative advancement", (): void => {
    // Two unit spheres at (0,0,0) and (1.55, 1.55, 0): their world AABBs
    // overlap, and OBB SAT alone cannot separate them, yet their Euclidean
    // surface distance is sqrt(1.55^2 + 1.55^2) - 2 = 0.192 m > 0.02 m travel.
    const sphere = new THREE.SphereGeometry(1, 24, 16);
    try {
      const a0 = new THREE.Matrix4();
      const b0 = new THREE.Matrix4().makeTranslation(1.55, 1.55, 0);
      const b1 = new THREE.Matrix4().makeTranslation(1.57, 1.55, 0);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(sphere, a0),
          rigidSnapshot(sphere, a0),
          rigidSnapshot(sphere, b0),
          rigidSnapshot(sphere, b1),
          false,
        ),
        false,
      );
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(sphere, a0),
          rigidSnapshot(sphere, a0),
          rigidSnapshot(sphere, b0),
          rigidSnapshot(sphere, b1),
          true,
        ),
        true,
      );
    } finally {
      sphere.dispose();
    }
  });

  test("refuses to prune when scale changes across the span", (): void => {
    const box = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    try {
      const a0 = new THREE.Matrix4();
      const b0 = new THREE.Matrix4().makeTranslation(1, 0, 0);
      const b1 = new THREE.Matrix4()
        .makeTranslation(1, 0, 0)
        .scale(new THREE.Vector3(2, 2, 2));
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(box, a0),
          rigidSnapshot(box, a0),
          rigidSnapshot(box, b0),
          rigidSnapshot(box, b1),
          true,
        ),
        false,
      );
    } finally {
      box.dispose();
    }
  });

  test("prunes reflected rigid bodies gliding tangentially near a stationary obstacle via directional conservative advancement", (): void => {
    const floor = new THREE.BoxGeometry(2, 0.1, 2);
    const foot = new THREE.BoxGeometry(0.1, 0.04, 0.2);
    try {
      const f0 = new THREE.Matrix4().makeTranslation(0, -0.05, 0);
      // Reflected foot (`scale.y = -1`, det = -1) gliding horizontally 0.02 m
      // above floor while moving 0.25 m along -Z (far larger than 0.02 m gap).
      const m0 = new THREE.Matrix4()
        .makeTranslation(0, 0.04, 0.2)
        .scale(new THREE.Vector3(1, -1, 1));
      const m1 = new THREE.Matrix4()
        .makeTranslation(0, 0.05, -0.05)
        .scale(new THREE.Vector3(1, -1, 1));
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(foot, m0),
          rigidSnapshot(foot, m1),
          rigidSnapshot(floor, f0),
          rigidSnapshot(floor, f0),
          false,
        ),
        true,
      );
    } finally {
      floor.dispose();
      foot.dispose();
    }
  });

  test("never prunes a thin plate a fast pin passes, at any scale", (): void => {
    for (const scale of [0.01, 1, 100]) {
      const plate = new THREE.BoxGeometry(scale, scale, 1e-4 * scale);
      const pin = new THREE.BoxGeometry(1e-3 * scale, 1e-3 * scale, 0.02 * scale);
      try {
        const p0 = new THREE.Matrix4();
        const from = new THREE.Matrix4().makeTranslation(0, 0, -2 * scale);
        const to = new THREE.Matrix4().makeTranslation(0, 0, 2 * scale);
        assert.equal(
          isRigidPairSeparatedOverSpan(
            rigidSnapshot(plate, p0),
            rigidSnapshot(plate, p0),
            rigidSnapshot(pin, from),
            rigidSnapshot(pin, to),
            true,
          ),
          false,
        );
      } finally {
        plate.dispose();
        pin.dispose();
      }
    }
  });

  test("proves the same near pass at every scale", (): void => {
    for (const scale of [0.01, 1, 100]) {
      const box = new THREE.BoxGeometry(scale, scale, scale);
      try {
        const still = new THREE.Matrix4();
        const from = new THREE.Matrix4().makeTranslation(-3 * scale, 1.001 * scale, 0);
        const to = new THREE.Matrix4().makeTranslation(3 * scale, 1.001 * scale, 0);
        assert.equal(
          isRigidPairSeparatedOverSpan(
            rigidSnapshot(box, still),
            rigidSnapshot(box, still),
            rigidSnapshot(box, from),
            rigidSnapshot(box, to),
            false,
          ),
          true,
        );
      } finally {
        box.dispose();
      }
    }
  });

  test("follows a turn close to a half turn", (): void => {
    // The rod sweeps a half disc of radius 1 on one side; the post stands clear
    // of it by 0.2 m on that side.
    const rod = new THREE.BoxGeometry(2, 0.05, 0.05);
    const post = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    try {
      const r0 = new THREE.Matrix4();
      const r1 = new THREE.Matrix4().makeRotationY(Math.PI - 1e-9);
      for (const [z, separated] of [
        [-1.3, true],
        [-0.5, false],
      ] as const) {
        const p0 = new THREE.Matrix4().makeTranslation(0, 0, z);
        assert.equal(
          isRigidPairSeparatedOverSpan(
            rigidSnapshot(rod, r0),
            rigidSnapshot(rod, r1),
            rigidSnapshot(post, p0),
            rigidSnapshot(post, p0),
            true,
          ),
          separated,
        );
      }
    } finally {
      rod.dispose();
      post.dispose();
    }
  });

  test("proves non-convex overlapping-OBB clearance using exact endpoint and CA distances while catching crossings", (): void => {
    // Non-convex L-shaped shell built from two closed boxes (vertical leg on
    // x in [-1, -0.5], y in [-1, 1]; horizontal leg on x in [-0.5, 1], y in [-1, -0.5]).
    // Its OBB covers [-1, 1] x [-1, 1], so a probe moving in the open quadrant
    // x > 0, y > 0 always overlaps the L-shape's OBB and relies strictly on Tier 2.
    const legA: THREE.BoxGeometry = new THREE.BoxGeometry(0.5, 2.0, 0.5);
    legA.translate(-0.75, 0, 0);
    const legB: THREE.BoxGeometry = new THREE.BoxGeometry(1.5, 0.5, 0.5);
    legB.translate(0.25, -0.75, 0);
    const posA: THREE.BufferAttribute = legA.getAttribute("position") as THREE.BufferAttribute;
    const posB: THREE.BufferAttribute = legB.getAttribute("position") as THREE.BufferAttribute;
    const idxA: THREE.BufferAttribute = legA.getIndex()!;
    const idxB: THREE.BufferAttribute = legB.getIndex()!;
    const mergedPos: Float32Array = new Float32Array((posA.count + posB.count) * 3);
    mergedPos.set(posA.array as Float32Array, 0);
    mergedPos.set(posB.array as Float32Array, posA.count * 3);
    const mergedIdx: Uint32Array = new Uint32Array(idxA.count + idxB.count);
    for (let i: number = 0; i < idxA.count; ++i) mergedIdx[i] = idxA.getX(i);
    for (let i: number = 0; i < idxB.count; ++i)
      mergedIdx[idxA.count + i] = idxB.getX(i) + posA.count;
    const lShape: THREE.BufferGeometry = new THREE.BufferGeometry();
    lShape.setAttribute("position", new THREE.BufferAttribute(mergedPos, 3));
    lShape.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    const probe: THREE.SphereGeometry = new THREE.SphereGeometry(0.15, 16, 12);
    try {
      const origin: THREE.Matrix4 = new THREE.Matrix4();
      // Probe moves diagonally inside the open notch from (0.2, 0.2, 0) to (0.65, 0.65, 0):
      // distance at start is ~0.55 m, distance at end is ~1.0 m, travel is ~0.636 m.
      // OBBs overlap completely (`useSurfaceCheck: false` returns false), while exact
      // start+end distances clear the span (`useSurfaceCheck: true` returns true).
      const p0: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(0.2, 0.2, 0);
      const p1: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(0.65, 0.65, 0);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(lShape, origin),
          rigidSnapshot(lShape, origin),
          rigidSnapshot(probe, p0),
          rigidSnapshot(probe, p1),
          false,
        ),
        false,
      );
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(lShape, origin),
          rigidSnapshot(lShape, origin),
          rigidSnapshot(probe, p0),
          rigidSnapshot(probe, p1),
          true,
        ),
        true,
      );

      // Probe translating across the vertical leg from x = -1.3 to x = 0.3 at y = 0.4
      // has clear endpoints yet crosses the leg mid-span: must never be pruned.
      const cross0: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(-1.3, 0.4, 0);
      const cross1: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(0.3, 0.4, 0);
      assert.equal(
        isRigidPairSeparatedOverSpan(
          rigidSnapshot(lShape, origin),
          rigidSnapshot(lShape, origin),
          rigidSnapshot(probe, cross0),
          rigidSnapshot(probe, cross1),
          true,
        ),
        false,
      );
    } finally {
      legA.dispose();
      legB.dispose();
      lShape.dispose();
      probe.dispose();
    }
  });

  test("areLocalRigidSurfacesSeparated returns a sound lower bound <= true distance on overlapping-AABB tilted meshes with default targetMargin", (): void => {
    const margin: number = 0.001;
    const trueGap: number = 0.08;
    const identity: THREE.Matrix4 = new THREE.Matrix4();

    // 1. Two differently sized slabs with 45-degree tilt baked into local geometry
    //    so `invA * worldB` is a pure diagonal translation and local AABBs overlap,
    //    forcing leaf descent into `triangleDistance` while distant leaf pairs have
    //    `leafLb >> trueGap`.
    const slabA: THREE.BoxGeometry = new THREE.BoxGeometry(2.0, 0.04, 1.0);
    slabA.rotateZ(Math.PI / 4);
    const slabB: THREE.BoxGeometry = new THREE.BoxGeometry(1.0, 0.04, 0.5);
    slabB.rotateZ(Math.PI / 4);

    // 2. Two 2-triangle tilted plates whose triangle AABBs overlap for every pair
    //    (`leafLb === 0`), which previously returned `Number.MAX_VALUE` when
    //    `triangleDistance` culled against `margin`.
    const plate: THREE.PlaneGeometry = new THREE.PlaneGeometry(2.0, 1.0);
    plate.rotateX(-Math.PI / 2);
    plate.rotateZ(Math.PI / 4);

    try {
      const slabShift: number = (0.04 + trueGap) * Math.SQRT1_2;
      const slabWorldB: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(
        -slabShift,
        slabShift,
        0,
      );
      const slabProven: number | null = areLocalRigidSurfacesSeparated(
        readCollisionTopology(slabA)!,
        identity,
        readCollisionTopology(slabB)!,
        slabWorldB,
        margin,
      );
      assert.ok(slabProven !== null);
      assert.ok(
        slabProven > margin && slabProven <= trueGap + 1e-6,
        `expected slab proven gap in (${margin}, ${trueGap}], got ${slabProven}`,
      );

      const plateShift: number = trueGap * Math.SQRT1_2;
      const plateWorldB: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(
        -plateShift,
        plateShift,
        0,
      );
      const plateTopo = readCollisionTopology(plate)!;
      const plateProven: number | null = areLocalRigidSurfacesSeparated(
        plateTopo,
        identity,
        plateTopo,
        plateWorldB,
        margin,
      );
      assert.ok(plateProven !== null);
      assert.ok(
        plateProven > margin && plateProven <= trueGap + 1e-6,
        `expected plate proven gap in (${margin}, ${trueGap}], got ${plateProven}`,
      );
    } finally {
      slabA.dispose();
      slabB.dispose();
      plate.dispose();
    }
  });
});
