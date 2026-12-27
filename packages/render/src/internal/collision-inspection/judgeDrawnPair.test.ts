import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IContactScope } from "./IContactScope";
import { judgeDrawnPair } from "./judgeDrawnPair";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";

const FREE: ICollisionSurfaceBudget = { posedVertices: null };

function box(width: number, height: number, depth: number): ICollisionTopology {
  return readCollisionTopology(new THREE.BoxGeometry(width, height, depth))!;
}

function rigid(
  topology: ICollisionTopology,
  at: readonly [number, number, number],
  budget: ICollisionSurfaceBudget = FREE,
): ICollisionPartSurface {
  return prepareRigidCollisionSurface(budget, topology, new THREE.Matrix4().makeTranslation(...at));
}

function judge(
  first: ICollisionPartSurface,
  second: ICollisionPartSurface,
  scopes: readonly IContactScope[] = [],
): CollisionHitResolution {
  return judgeDrawnPair({
    first,
    second,
    give: 0,
    scopes,
    budget: { comparisons: null, surfaceTriangles: null },
  });
}

/** A bar of 2 m along x, posed anew as a skin is, whose vertices belong to one of two joints. */
function bar(): ICollisionPartSurface["read"] {
  const topology: ICollisionTopology = box(2, 1, 1);
  return prepareLazyCollisionSurface(
    FREE,
    topology,
    (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
      target.fromBufferAttribute(topology.positions, vertex),
    0,
    (vertex: number): string => (topology.positions.getX(vertex) < 0 ? "left" : "right"),
  );
}

/** A block that lies 0.01 m deep in the top of the bar, at one of its ends. */
function block(end: -1 | 1): ICollisionPartSurface {
  return rigid(box(0.5, 0.5, 0.5), [0.85 * end, 0.74, 0]);
}

describe("judgeDrawnPair", (): void => {
  test("judges a pair alike at the origin and a kilometre away", (): void => {
    const cube: ICollisionTopology = box(1, 1, 1);
    for (const away of [0, 1000]) {
      const at = (depth: number): CollisionHitResolution =>
        judge(
          rigid(cube, [away, away, -away]),
          rigid(cube, [away + 1 - depth, away + 0.25, 0.25 - away]),
        );
      const deep: CollisionHitResolution = at(0.00003);
      assert.ok(deep.success && deep.type === "witness", `${away} m away`);
      assert.ok(Math.abs(deep.separation + 0.00003) < 1e-9, `${deep.separation}`);
      assert.deepEqual(at(0.000005), { success: true, type: "clear" });
    }
  });

  test("admits a depth at the joint that an allowance names and at no other", (): void => {
    const scopes = (joint: string): IContactScope[] => [
      { first: [joint], second: undefined, maxPenetration: 0.02 },
    ];
    const permitted: CollisionHitResolution = judge({ read: bar() }, block(-1), scopes("left"));
    assert.ok(permitted.success && permitted.type === "permitted");
    assert.ok(Math.abs(permitted.separation + 0.01) < 1e-7);
    assert.equal(permitted.allowance, 0.02);
    for (const refused of [
      judge({ read: bar() }, block(1), scopes("left")),
      judge({ read: bar() }, block(-1), scopes("tail")),
    ])
      assert.ok(refused.success && refused.type === "witness");
  });

  test("judges the piece of a surface that a part owns, and no pair of pieces of one surface", (): void => {
    const read: ICollisionPartSurface["read"] = bar();
    const left: ICollisionPartSurface = { read, owns: (point): boolean => point.x < 0 };
    const right: ICollisionPartSurface = { read, owns: (point): boolean => point.x >= 0 };
    const met: CollisionHitResolution = judge(left, block(-1));
    assert.ok(met.success && met.type === "witness");
    assert.deepEqual(judge(right, block(-1)), { success: true, type: "clear" });
    assert.deepEqual(judge(left, right), { success: false, type: "incomplete" });
  });

  test("charges the vertices of a rigid surface once for all of its pairs", (): void => {
    const cube: ICollisionTopology = box(1, 1, 1);
    const budget: { posedVertices: number } = { posedVertices: 3 * cube.positions.count - 1 };
    const [one, two, three]: readonly ICollisionPartSurface[] = [0, 0.9, 1.8].map(
      (x: number): ICollisionPartSurface => rigid(cube, [x, 0, 0], budget),
    );
    assert.ok(judge(one!, two!).success);
    assert.ok(judge(two!, one!).success);
    assert.equal(budget.posedVertices, cube.positions.count - 1);
    assert.deepEqual(judge(two!, three!), { success: false, type: "budget" });
  });
});
