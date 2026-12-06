import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { sameHoldTarget } from "./sameHoldTarget";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const SITE: IAutoMovieMotionHumanBase.IHoldTarget = { type: "site", entity: "rope", site: "line" };
const OFFSET: IAutoMovieMotionHumanBase.IHoldTarget = {
  type: "offset",
  of: { type: "site", entity: "rope", site: "line" },
  transform: { position: { x: 0, y: 0.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

test("treats absent targets as equal only to each other", () => {
  assert.equal(sameHoldTarget(undefined, undefined), true);
  assert.equal(sameHoldTarget(SITE, undefined), false);
  assert.equal(sameHoldTarget(undefined, SITE), false);
});

test("matches an offset field by field, reading absent axes as the anchor's", () => {
  assert.equal(sameHoldTarget(OFFSET, structuredClone(OFFSET)), true);
  assert.equal(sameHoldTarget(OFFSET, { ...OFFSET, axes: "of" }), true);
  assert.equal(sameHoldTarget(OFFSET, { ...OFFSET, axes: "world" }), false);
  if (OFFSET.type !== "offset") throw new Error("fixture");
  const moved = { ...OFFSET, transform: { ...OFFSET.transform, position: { x: 0, y: 0.5, z: 0 } } };
  const turned = { ...OFFSET, transform: { ...OFFSET.transform, rotation: { x: 0, y: 1, z: 0, w: 0 } } };
  const elsewhere = { ...OFFSET, of: { type: "site" as const, entity: "rope", site: "knot" } };
  for (const other of [moved, turned, elsewhere]) assert.equal(sameHoldTarget(OFFSET, other), false);
});

test("never matches an offset with its own anchor", () => {
  assert.equal(sameHoldTarget(OFFSET, SITE), false);
  assert.equal(sameHoldTarget(SITE, OFFSET), false);
  assert.equal(sameHoldTarget(SITE, { ...SITE }), true);
});
