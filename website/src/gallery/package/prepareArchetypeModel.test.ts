import { AutoMovieArchetypeBook, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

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

  test("passes through the reader's posed sample and findings without local clamping or probing", (): void => {
    assert.notDeepEqual(closed.value.parts, rest.value.parts);
    for (const pinch of [2 * travel, -travel] as const) {
      const direct = model.reader.read({ type: "pose", state: { pinch: [pinch] } });
      assert.ok(!direct.success && direct.errors.length > 0 && direct.value !== null, `${pinch} is reported`);
      const spy = vi.spyOn(model.reader, "read");
      try {
        const posed = prepareArchetypeModel.pose(model, { pinch: [pinch] });
        assert.deepEqual(spy.mock.calls, [[{ type: "pose", state: { pinch: [pinch] } }]]);
        assert.ok(!posed.success);
        assert.deepEqual(posed.errors, direct.errors);
        assert.deepEqual(posed.warnings, direct.warnings);
        assert.deepEqual(posed.value.parts, direct.value.parts);
        assert.deepEqual(posed.value.affordances, direct.value.affordances);
      } finally {
        spy.mockRestore();
      }
    }
  });

  test("keeps the current model when the reader fails without a fallback pose", (): void => {
    const direct = model.reader.read({ type: "pose", state: { pinch: [2 * travel] } });
    assert.ok(!direct.success && direct.errors.length > 0);
    const spy = vi.spyOn(model.reader, "read").mockReturnValueOnce({
      success: false,
      value: null,
      errors: direct.errors,
      warnings: direct.errors,
    });
    try {
      const posed = prepareArchetypeModel.pose(model, { pinch: [2 * travel] });
      assert.deepEqual(spy.mock.calls, [[{ type: "pose", state: { pinch: [2 * travel] } }]]);
      assert.ok(!posed.success);
      assert.equal(posed.value, model);
      assert.deepEqual(posed.errors, direct.errors);
      assert.deepEqual(posed.warnings, direct.errors);
    } finally {
      spy.mockRestore();
    }
  });

  test("a joint the model does not have is reported and the others keep their pose", (): void => {
    for (const state of [{ wing: [1], pinch: [travel] }, { pinch: [travel], wing: [1] }]) {
      const posed = prepareArchetypeModel.pose(model, state);
      assert.ok(!posed.success && posed.errors.length > 0);
      assert.deepEqual(posed.value.parts, closed.value.parts);
    }
  });

  test("reuses a supplied compiler session without closing it", (): void => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const closeSpy = vi.spyOn(session, "close");
    try {
      const first = ArchetypeRegistry.construct(chopsticks, { id: "sticks-a" }, undefined, session);
      const second = ArchetypeRegistry.construct(chopsticks, { id: "sticks-b" }, undefined, session);
      assert.ok(first.success && second.success);
      assert.equal(closeSpy.mock.calls.length, 0);
    } finally {
      closeSpy.mockRestore();
      session.close();
    }
  });

  test("compiles and poses a part-model declaration", (): void => {
    const declaration = AutoMovieArchetypePart.model(
      "book",
      AutoMovieArchetypePart.use(AutoMovieArchetypeBook.part()),
    );
    const prepared = prepareArchetypeModel(declaration);
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const hinge = prepared.value.reader.joints.find(({ id }): boolean => id === "hinge");
    assert.ok(hinge !== undefined);
    const posed = prepareArchetypeModel.pose(prepared.value, { hinge: [90] });
    assert.ok(posed.success);
    assert.notDeepEqual(posed.value.parts, prepared.value.parts);
  });
});
