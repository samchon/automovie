import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GalleryArchetype } from "./package/GalleryArchetype";

describe("GalleryArchetype compiler-backed adapter", () => {
  test("builds and poses an articulated archetype and publishes joint travel ranges from the model reader", () => {
    const rest = GalleryArchetype.build({
      subject: "createBook",
      variant: "",
      seed: null,
      state: {},
      affordances: false,
    });
    assert.equal(rest.success, true);
    const hinge = rest.value.view.affordances.find((item) => item.id === "hinge");
    assert.ok(hinge?.travel, "book hinge exposes a compiled travel range");
    assert.ok(hinge.travel.maximum > hinge.travel.minimum);
    assert.equal(hinge.travel.unit, "degrees");

    const mid = (hinge.travel.minimum + hinge.travel.maximum) / 2;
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

  test("compiling the gallery declaration twice in one session executes once and reuses deterministically", () => {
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
      const first = compiler.model.product(id, { type: "joints" });
      assert.equal(first.success, true);
      const executesAfterFirst = events.filter((event) => event.type === "execute").length;
      const second = compiler.model.product(id, { type: "joints" });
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
    const hinge = rest.value.view.affordances.find((item) => item.id === "hinge");
    assert.ok(hinge?.travel, "door hinge exposes a compiled travel range");
    assert.ok(hinge.travel.maximum > hinge.travel.minimum);
    assert.equal(hinge.travel.unit, "degrees");
    assert.match(hinge.color, /^#[0-9a-f]{6}$/);
    assert.equal(GalleryArchetype.color("hinge"), hinge.color);
    const pull = rest.value.view.affordances.find((item) => item.id === "pull");
    assert.ok(pull !== undefined);
    assert.equal(pull.travel, null);
    assert.match(pull.color, /^#[0-9a-f]{6}$/);
  });
});
