import type { IHold } from "./tree-climb-route/IHold";
import type { IStance } from "./tree-climb-route/IStance";
import { treeClimbRouteExpand } from "./treeClimbRouteExpand";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function hold(part: IHold["part"], key: string): IHold {
  return { part, kind: part.endsWith("Hand") ? "grip" : "bear", key, point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
}
function keys(stance: IStance): string[] {
  return stance.holds.map((h) => `${h.part}:${h.key}`).sort();
}

const START: IStance = {
  holds: [hold("leftFoot", "g"), hold("rightFoot", "g"), hold("leftHand", "b0"), hold("rightHand", "b0")],
  event: "start",
};

test("keeps the first stance as it is", () => {
  assert.deepEqual(treeClimbRouteExpand([START]), [START]);
});

test("moves the feet before the hands, each group one stance", () => {
  const next: IStance = {
    holds: [hold("leftFoot", "b0"), hold("rightFoot", "b0"), hold("leftHand", "b1"), hold("rightHand", "b1")],
    event: "up",
  };
  const out: IStance[] = treeClimbRouteExpand([START, next]);
  assert.deepEqual(out.map((s) => s.event), ["start", "upFeet", "up"]);
  assert.deepEqual(keys(out[1]!), ["leftFoot:b0", "leftHand:b0", "rightFoot:b0", "rightHand:b0"]);
  assert.deepEqual(keys(out[2]!), keys(next));
});

test("takes new holds first and lets go last, so no stance drops a held limb early", () => {
  const sat: IStance = {
    holds: [hold("seat", "seat0"), hold("leftHand", "b1"), hold("rightHand", "b0")],
    event: "astride",
  };
  const out: IStance[] = treeClimbRouteExpand([START, sat]);
  assert.deepEqual(out.map((s) => s.event), ["start", "astrideTake", "astrideHands", "astride"]);
  assert.ok(keys(out[1]!).includes("seat:seat0") && keys(out[1]!).includes("leftFoot:g"));
  assert.deepEqual(keys(out[3]!), ["leftHand:b1", "rightHand:b0", "seat:seat0"]);
});

test("approaches through the intermediate stances and prefers on the last", () => {
  const prefer: NonNullable<IStance["prefer"]> = { pitch: 10, roll: 0, joints: {} };
  const approach: NonNullable<IStance["approach"]> = { pitch: -5, roll: 0, joints: {} };
  const next: IStance = {
    holds: [hold("leftFoot", "b0"), hold("rightFoot", "b0"), hold("leftHand", "b1"), hold("rightHand", "b1")],
    event: "up",
    prefer,
    approach,
  };
  const out: IStance[] = treeClimbRouteExpand([START, next]);
  assert.equal(out[1]!.prefer, approach);
  assert.equal(out[2]!.prefer, prefer);
});

test("adds no stance when nothing moves", () => {
  const same: IStance = { holds: START.holds, event: "rest" };
  assert.deepEqual(treeClimbRouteExpand([START, same]).map((s) => s.event), ["start"]);
});
