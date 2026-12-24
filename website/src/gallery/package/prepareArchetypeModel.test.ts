import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { prepareArchetypeModel } from "./prepareArchetypeModel";

describe("prepareArchetypeModel.pose", (): void => {
  const chopsticks = ArchetypeRegistry.get("createChopsticks");
  assert.ok(chopsticks !== undefined);
  const built = ArchetypeRegistry.construct(chopsticks, { id: "sticks" });
  assert.ok(built.success);
  const model: prepareArchetypeModel.IModel = built.value;
  const hinge = model.affordances.find(({ id }): boolean => id === "pinch");
  assert.ok(hinge?.kind === "hinge" && hinge.travel !== undefined && hinge.travel > 0);
  const travel: number = hinge.travel;
  const closed = prepareArchetypeModel.pose(model, { pinch: [travel] });
  const rest = prepareArchetypeModel.pose(model, {});
  assert.ok(closed.success && rest.success);

  test("a coordinate past its joint's range is drawn at the nearest end, with the finding", (): void => {
    assert.notDeepEqual(closed.value.parts, rest.value.parts);
    for (const [pinch, nearest] of [[2 * travel, closed.value], [-travel, rest.value]] as const) {
      const posed = prepareArchetypeModel.pose(model, { pinch: [pinch] });
      assert.ok(!posed.success && posed.errors.length > 0, `${pinch} is reported`);
      assert.deepEqual(posed.value.parts, nearest.parts);
      assert.deepEqual(posed.value.affordances, nearest.affordances);
    }
  });

  test("a joint the model does not have is reported and the others keep their pose", (): void => {
    for (const state of [{ wing: [1], pinch: [travel] }, { pinch: [travel], wing: [1] }]) {
      const posed = prepareArchetypeModel.pose(model, state);
      assert.ok(!posed.success && posed.errors.length > 0);
      assert.deepEqual(posed.value.parts, closed.value.parts);
    }
  });
});
