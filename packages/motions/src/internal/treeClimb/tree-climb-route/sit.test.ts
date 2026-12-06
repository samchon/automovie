import type { ITree } from "../tree-limbs/ITree";
import type { IHold } from "./IHold";
import type { IStance } from "./IStance";
import { sit } from "./sit";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const TREE: ITree = {
  subject: "oak",
  bole: { foot: { x: 0, y: 0, z: 0 }, radius: 0.3 },
  branches: [
    {
      index: 0,
      site: "branch0",
      root: { x: 0.3, y: 2, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
      length: 2,
      radius: 0.08,
      load: 1200,
      seat: { x: 0.75, y: 2.08, z: 0.01 },
    },
  ],
};
const GRIP: IHold = { part: "leftHand", kind: "grip", key: "branch1", point: { x: 0.5, y: 3, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
const FOOT: IHold = { part: "leftFoot", kind: "bear", key: "branch0", point: { x: 0.6, y: 2.08, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
const STANDING: IStance = { holds: [GRIP, FOOT], event: "stand" };

test("lifts the feet off the branch while the hands keep their holds", () => {
  const [hang] = sit(TREE, STANDING, 0);
  assert.equal(hang!.event, "lift");
  assert.deepEqual(hang!.holds, [GRIP]);
});

test("then seats on the branch's seat, bearing at its distance out", () => {
  const [, astride] = sit(TREE, STANDING, 0);
  assert.equal(astride!.event, "astride");
  const seat: IHold = astride!.holds[0]!;
  assert.equal(seat.part, "seat");
  assert.equal(seat.kind, "bear");
  assert.deepEqual(seat.point, TREE.branches[0]!.seat);
  assert.deepEqual(seat.normal, { x: 0, y: 1, z: 0 });
  assert.equal(seat.branch?.index, 0);
  assert.ok(Math.abs(seat.branch!.out - 0.45) < 1e-12);
  assert.deepEqual(astride!.holds.slice(1), [GRIP]);
});

test("prefers the same astride pose through both stances", () => {
  const [hang, astride] = sit(TREE, STANDING, 0);
  assert.ok(hang!.prefer !== undefined);
  assert.equal(hang!.prefer, astride!.prefer);
});
