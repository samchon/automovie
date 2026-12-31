import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createCollisionPrismGeometry } from "../test/render/createCollisionPrismGeometry";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IContactScope } from "./IContactScope";
import { judgeDrawnPair } from "./judgeDrawnPair";
import { judgeDrawnRoom } from "./judgeDrawnRoom";
import { placeRigidSurface } from "./placeRigidSurface";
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
  give: number = 0,
  budget: ICollisionWitnessBudget = { comparisons: null, surfaceTriangles: null },
): CollisionHitResolution {
  return judgeDrawnPair({ first, second, give, scopes, budget });
}

/** Half of a bar of 1 m by 1 m along x, shifted along x. */
function prism(
  from: number,
  to: number,
  half: "below" | "above" = "below",
  shift: number = 0,
): ICollisionPartSurface {
  return rigid(readCollisionTopology(createCollisionPrismGeometry(from, to, half))!, [shift, 0, 0]);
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

  test("distinguishes a common ball from an edge inside the other body", (): void => {
    const cube: ICollisionPartSurface = rigid(box(1, 1, 1), [0, 0, 0]);
    const inCube = ({ x, y, z }: THREE.Vector3Like): number =>
      0.5 - Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    // The distance to the slanted side is the rest of y + z up to 1, across the diagonal.
    const inBar = (from: number, to: number) => ({ x, y, z }: THREE.Vector3Like): number =>
      Math.min(x - from, to - x, y, z, (1 - y - z) * Math.SQRT1_2);
    for (const [name, first, second, depthAt] of [
      ["equal cubes", cube, rigid(box(1, 1, 1), [0, 0, 0]), inCube],
      ["equal bars", prism(0, 2), prism(0, 2), inBar(0, 2)],
      ["bars along one axis", prism(0, 2), prism(0, 2, "below", 1), inBar(1, 2)],
    ] as const)
      for (const [a, b] of [[first, second], [second, first]] as const) {
        const met: CollisionHitResolution = judge(a, b);
        assert.ok(met.success && met.type === "witness", name);
        assert.ok(met.separation < -0.00001, name);
        assert.ok(depthAt(met.point) >= -met.separation - 1e-6, `${name} at ${JSON.stringify(met.point)}`);
        assert.equal(met.cut, undefined);
      }
    const small: ICollisionPartSurface = rigid(box(0.2, 0.2, 0.2), [0, 0, 0]);
    for (const [a, b] of [[cube, small], [small, cube]] as const) {
      // A strictly enclosed cube has no intersections with the enclosing surface.
      const edge: CollisionHitResolution = judge(a, b);
      assert.ok(edge.success && edge.type === "witness");
      assert.equal(edge.cut, 0);
      assert.ok(Math.abs(edge.separation + 0.4) <= 1e-6);
      assert.ok(inCube(edge.point) >= -edge.separation - 1e-6);
    }
    const around: ICollisionPartSurface = rigid(box(2, 1, 1), [1, 0.5, 0.5]);
    const inside: ICollisionPartSurface = prism(0, 2);
    for (const [a, b] of [[around, inside], [inside, around]] as const) {
      // The diagonal from (0, 1, 0) to (2, 0, 1) lies on the slanted face.
      // Its midpoint lies half a metre inside the box and on the prism.
      const edge: CollisionHitResolution = judge(a, b);
      assert.ok(edge.success && edge.type === "witness");
      assert.deepEqual(edge.point, { x: 1, y: 0.5, z: 0.5 });
      assert.ok(Math.abs(edge.separation + 0.5) <= 1e-6);
      // The other faces touch the box. Their triangle intersections include the end diagonals.
      assert.ok(edge.cut !== undefined && edge.cut >= 2 * Math.SQRT2);
      const room: CollisionHitResolution | null = judgeDrawnRoom(
        {
          a: { surface: placeRigidSurface(a)! },
          b: { surface: placeRigidSurface(b)! },
          tolerance: 0.00001,
        },
        false,
        { comparisons: null, surfaceTriangles: null },
      );
      assert.ok(room?.success && room.type === "witness");
      assert.ok(room.separation < -0.00001);
      assert.ok(inBar(0, 2)(room.point) >= -room.separation - 1e-6);
    }
  });

  test("clears closed bodies that touch or stand apart, and a sheet on a body", (): void => {
    const lower: ICollisionPartSurface = prism(0, 2);
    const sheet: ICollisionTopology = readCollisionTopology(new THREE.PlaneGeometry(1, 1))!;
    for (const [name, first, second] of [
      ["halves of one box", lower, prism(0, 2, "above")],
      ["bars end to end", lower, prism(0, 2, "below", 2)],
      ["bars end to end, of the other half", lower, prism(0, 2, "above", 2)],
      ["halves apart along x", lower, prism(0, 2, "above", 2.5)],
      ["a sheet on a cube", rigid(box(1, 1, 1), [0, 0, 0]), rigid(sheet, [0, 0, 0.5])],
    ] as const)
      for (const [a, b] of [[first, second], [second, first]] as const)
        assert.deepEqual(judge(a, b), { success: true, type: "clear" }, name);
  });

  test("admits a common room by the give or an allowance of the pair, and by one of a joint there alone", (): void => {
    const cube: ICollisionPartSurface = rigid(box(2, 1, 1), [0, 0, 0]);
    const scopes = (maxPenetration: number, joint?: string): IContactScope[] => [
      { first: joint === undefined ? undefined : [joint], second: undefined, maxPenetration },
    ];
    // No ball in the common bar has a radius of more than half of its height.
    assert.deepEqual(judge({ read: bar() }, cube, [], 0.5), { success: true, type: "clear" });
    const beyond: CollisionHitResolution = judge({ read: bar() }, cube, [], 0.2);
    assert.ok(beyond.success && beyond.type === "witness" && beyond.separation < -0.2);

    const permitted: CollisionHitResolution = judge({ read: bar() }, cube, scopes(0.5));
    assert.ok(permitted.success && permitted.type === "permitted");
    assert.equal(permitted.allowance, 0.5);
    assert.ok(permitted.separation < -0.00001 && permitted.separation >= -0.5);
    const deeper: CollisionHitResolution = judge({ read: bar() }, cube, scopes(0.2));
    assert.ok(deeper.success && deeper.type === "witness" && deeper.separation < -0.2);

    for (const depth of [0.2, 0.5]) {
      const far: CollisionHitResolution = judge({ read: bar() }, cube, scopes(depth, "left"));
      assert.ok(far.success && far.type === "witness");
    }
    // Outside of the named joint nothing is admitted. The joint of a place is that of the corner with
    // the greatest of three weights, so no place of the right one lies beyond x = -1/3.
    const outside: CollisionHitResolution = judge({ read: bar() }, cube, scopes(0.5, "left"));
    assert.ok(outside.success && outside.type === "witness" && outside.point.x >= -1 / 3 - 1e-6);
    const both: CollisionHitResolution = judge({ read: bar() }, cube, [
      ...scopes(0.5, "left"), ...scopes(0.5, "right"),
    ]);
    assert.ok(both.success && both.type === "permitted" && both.allowance === 0.5);
  });

  test("tells the room of the piece that a part owns, and not that of another piece", (): void => {
    const read: ICollisionPartSurface["read"] = bar();
    const right: ICollisionPartSurface = { read, owns: (point): boolean => point.x >= 0 };
    // Equal in section, so no edge of either goes into the other.
    const met: CollisionHitResolution = judge(right, rigid(box(2, 1, 1), [0, 0, 0]));
    assert.ok(met.success && met.type === "witness" && met.point.x >= -1 / 3 - 1e-6);
    assert.deepEqual(judge(right, rigid(box(0.2, 1, 1), [-0.9, 0, 0])), { success: true, type: "clear" });
  });

  test("charges the search for a common room to the triangles, and ends with them", (): void => {
    const spend = (left: number): { readonly told: CollisionHitResolution; readonly spent: number } => {
      const budget = { comparisons: 1, surfaceTriangles: left };
      const told: CollisionHitResolution = judge(prism(0, 2), prism(0, 2, "above"), [], 0, budget);
      return { told, spent: left - budget.surfaceTriangles };
    };
    const { told, spent }: ReturnType<typeof spend> = spend(1_000_000);
    assert.deepEqual(told, { success: true, type: "clear" });
    assert.ok(spent > 0);
    assert.deepEqual(spend(spent), { told, spent });
    assert.deepEqual(spend(spent - 1).told, { success: false, type: "budget" });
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
