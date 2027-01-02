import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GalleryArchetype } from "./package/GalleryArchetype";

test("two gallery builds in one live session reuse the book's compiled products", () => {
  const events: IAutoMovieCompilerExecution[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => events.push(event) });
  try {
    const request = { subject: "createBook", variant: "", seed: 1, state: {}, affordances: false };
    const first = GalleryArchetype.build(request, compiler);
    assert.equal(first.success, true);
    assert.ok(events.some(({ type }) => type === "execute"));
    events.length = 0;
    const next = GalleryArchetype.build({ ...request }, compiler);
    assert.equal(next.success, true);
    assert.deepEqual(next.value.view, first.value.view);
    assert.ok(events.some(({ type }) => type === "reuse"));
    assert.deepEqual(events.filter(({ type }) => type === "execute"), []);
  } finally {
    compiler.close();
  }
});

describe("GalleryArchetype compiler-backed adapter", () => {
  test("a borrowed session agrees with independent book builds after inherited state, refusal and undo", () => {
    const compiler = new AutoMovieCompiler();
    const request = { subject: "createBook", variant: "", seed: 1, affordances: true };
    const inherited: Record<string, number> = Object.create({ hinge: 9999 });
    const states: Record<string, number>[] = [inherited, { hinge: 90 }, { hinge: 9999 }, { hinge: 0 }, {}];
    try {
      for (const state of states) {
        const retained = GalleryArchetype.build({ ...request, state }, compiler);
        const fresh = GalleryArchetype.build({ ...request, state: { ...state } });
        assert.equal(retained.success, fresh.success);
        assert.equal(retained.success, !Object.hasOwn(state, "hinge") || state["hinge"] !== 9999);
        if (!retained.success && !fresh.success) assert.deepEqual(retained.errors, fresh.errors);
        assert.deepEqual(retained.warnings, fresh.warnings);
        assert.ok(retained.value && fresh.value);
        const left = retained.value.archetype;
        const right = fresh.value.archetype;
        assert.deepEqual(retained.value.view, fresh.value.view);
        assert.deepEqual(left.parts, right.parts);
        assert.deepEqual(left.affordances, right.affordances);
        assert.ok(left.reader.close && right.reader.close);
        left.reader.close();
        assert.equal(left.reader.read({ type: "pose", state: {} }).success, false);
        assert.equal(right.reader.read({ type: "pose", state: {} }).success, true);
        right.reader.close();
      }
    } finally {
      compiler.close();
    }
  });

  test("builds and poses an articulated archetype and publishes joint travel ranges from the model reader", () => {
    const rest = GalleryArchetype.build({
      subject: "createBook",
      variant: "",
      seed: null,
      state: {},
      affordances: false,
    });
    assert.equal(rest.success, true);
    const hinge = rest.value.view.joints.find((item) => item.id === "hinge")?.axes[0];
    assert.ok(hinge, "book hinge exposes a compiled travel range");
    assert.ok(hinge.maximum > hinge.minimum);
    assert.equal(hinge.unit, "degrees");
    assert.equal(hinge.name, null);

    const mid = (hinge.minimum + hinge.maximum) / 2;
    const posed = GalleryArchetype.build({
      subject: "createBook",
      variant: "",
      seed: null,
      state: { hinge: mid },
      affordances: false,
    });
    assert.equal(posed.success, true);
    assert.ok(posed.value.archetype.parts.length > 0);
    assert.equal(posed.value.view.name, rest.value.view.name);
  });

  test("refuses unknown subjects and out-of-range articulation travel while retaining rest view on pose refusal", () => {
    const missing = GalleryArchetype.build({
      subject: "createNonexistentSubject",
      variant: "",
      seed: null,
      state: {},
      affordances: false,
    });
    assert.equal(missing.success, false);
    assert.equal(missing.value, null);
    assert.ok(missing.errors.length > 0);

    const outOfRange = GalleryArchetype.build({
      subject: "createBook",
      variant: "",
      seed: null,
      state: { hinge: 9999 },
      affordances: false,
    });
    assert.equal(outOfRange.success, false);
    assert.ok(outOfRange.errors.length > 0);
    assert.ok(outOfRange.value !== null, "rest fallback view remains inspectable on pose refusal");
  });

  test("compiling the shown declaration twice in one session executes once and reuses deterministically", () => {
    const built = GalleryArchetype.build({
      subject: "createBook",
      variant: "",
      seed: null,
      state: {},
      affordances: false,
    });
    assert.equal(built.success, true);

    const events: IAutoMovieCompilerExecution[] = [];
    const compiler = new AutoMovieCompiler({ observe: (event) => events.push(event) });
    try {
      const submitted = compiler.replace([built.value.archetype.declaration]);
      assert.equal(submitted.success, true);
      const id = built.value.archetype.declaration.id;
      const source = { target: "part-model", id } as const;
      const first = compiler.model.product(source, { type: "joints" });
      assert.equal(first.success, true);
      const executesAfterFirst = events.filter((event) => event.type === "execute").length;
      const second = compiler.model.product(source, { type: "joints" });
      assert.equal(second.success, true);
      const executesAfterSecond = events.filter((event) => event.type === "execute").length;
      const reusesAfterSecond = events.filter((event) => event.type === "reuse").length;
      assert.ok(executesAfterFirst > 0);
      assert.equal(executesAfterSecond, executesAfterFirst);
      assert.ok(reusesAfterSecond > 0);
    } finally {
      compiler.close();
    }
  });

  test("reads articulation travel and mark colours directly from geometry for a hinged door", () => {
    const rest = GalleryArchetype.build({
      subject: "createDoor",
      variant: "hinged",
      seed: 1,
      state: {},
      affordances: true,
    });
    assert.equal(rest.success, true);
    const travel = rest.value.view.joints.find((item) => item.id === "hinge")?.axes[0];
    assert.ok(travel, "door hinge exposes a compiled travel range");
    assert.ok(travel.maximum > travel.minimum);
    assert.equal(travel.unit, "degrees");
    const hinge = rest.value.view.affordances.find((item) => item.id === "hinge");
    assert.ok(hinge !== undefined);
    assert.match(hinge.color, /^#[0-9a-f]{6}$/);
    const pull = rest.value.view.affordances.find((item) => item.id === "pull");
    assert.ok(pull !== undefined);
    assert.ok(rest.value.view.joints.every((item) => item.id !== "pull"), "a grip is no joint");
    assert.match(pull.color, /^#[0-9a-f]{6}$/);
    assert.notEqual(pull.color, hinge.color, "each kind has its own colour");
  });

  test("offers every axis of every joint of a model and moves each one", () => {
    const request = {
      subject: "createSpider", variant: "", seed: null, state: {}, affordances: false,
    };
    const rest = GalleryArchetype.build(request);
    assert.equal(rest.success, true);
    const { archetype, view } = rest.value;
    const several = view.joints.find(({ axes }) => axes.length > 1);
    assert.ok(several, "the model has a joint with several axes");
    assert.equal(new Set(several.axes.map(({ key }) => key)).size, several.axes.length);
    assert.equal(several.axes[0]!.key, several.id, "a saved address moves the first axis");
    // Every joint with travel is offered or said to follow another.
    for (const joint of archetype.reader.joints)
      if (joint.axes.some(({ range }) => range === null || range[1] > range[0])) {
        const offered = view.joints.find(({ id }) => id === joint.id);
        assert.ok(offered, `${joint.id} is offered`);
        if (offered.follows === null) assert.equal(offered.axes.length, joint.axes.length);
      }
    for (const { key, minimum, maximum } of several.axes) {
      if (maximum <= minimum) continue;
      const moved = GalleryArchetype.build({
        ...request, state: { [key]: maximum > 0 ? maximum / 2 : minimum / 2 },
      });
      assert.equal(moved.success, true, `${key} moves`);
      assert.notDeepEqual(
        moved.value.archetype.parts.map(({ transform }) => transform),
        archetype.parts.map(({ transform }) => transform),
        `${key} moves a part`,
      );
    }
  });
});
