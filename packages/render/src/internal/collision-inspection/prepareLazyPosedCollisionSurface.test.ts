import { Box3, Float32BufferAttribute, Vector3 } from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollisionTopology } from "./ICollisionTopology";
import { prepareLazyPosedCollisionSurface } from "./prepareLazyPosedCollisionSurface";

test("refuses an over-budget surface before it prepares or reads its vertices", () => {
  const budget = { posedVertices: 2 };
  const read = prepareLazyPosedCollisionSurface(
    budget,
    triangle(),
    () => assert.fail("A refused surface must never prepare its reader"),
    undefined,
    false,
  );

  const refusal = read();
  assert.deepEqual(refusal, { success: false, type: "budget" });
  assert.equal(budget.posedVertices, 2);
  budget.posedVertices = 3;
  assert.equal(read(), refusal);
});

test("charges a complete posed surface once and reuses its result", () => {
  const budget = { posedVertices: 3 };
  const topology = triangle();
  const reads: number[] = [];
  let preparations = 0;
  const read = prepareLazyPosedCollisionSurface(
    budget,
    topology,
    () => {
      ++preparations;
      return {
        error: 0,
        pose: (vertex: number, target: Vector3): Vector3 => {
          reads.push(vertex);
          return target.fromBufferAttribute(topology.positions, vertex);
        },
      };
    },
    undefined,
    false,
  );

  assert.equal(preparations, 0);
  const result = read();
  assert.equal(result.success, true);
  assert.equal(read(), result);
  assert.equal(preparations, 1);
  assert.equal(budget.posedVertices, 0);
  assert.deepEqual(reads, [0, 1, 2]);
});

function triangle(): ICollisionTopology {
  return {
    positions: new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
    triangles: new Uint32Array([0, 1, 2]),
    bounds: new Box3(new Vector3(), new Vector3(1, 1, 0)),
    closed: false,
  };
}
