import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareStrikingLegGoal } from "./prepareStrikingLegGoal";

describe("prepareStrikingLegGoal", () => {
  const point = { x: 0.1, y: 0.08, z: 0 };
  const hint = { x: 0.1, y: 0.5, z: 0.2 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const contact = { x: 0, y: -0.08, z: 0.12 };

  test("attaches planted and contact only when planted is true", () => {
    const planted = prepareStrikingLegGoal(point, hint, rotation, true, contact);
    assert.equal(planted.point, point);
    assert.equal(planted.bend, hint);
    assert.equal(planted.rotation, rotation);
    assert.equal(planted.planted, true);
    assert.equal(planted.contact, contact);

    const free = prepareStrikingLegGoal(point, hint, rotation, false, contact);
    assert.equal(free.planted, undefined);
    assert.equal(free.contact, undefined);
  });
});
