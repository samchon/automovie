import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartDefaults,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionVariationCompiler,
} from "../../../../index";

let average: IAutoMovieMotionHumanActionContext;
let tall: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  average = motionActionContext(await humanFixtureBody("m-average"), {});
  tall = motionActionContext(await humanFixtureBody("m-tall"), {});
});

/** Compile a fixed hold as long as the `cut.smooth` default under the given override parts. */
function compileHold(overrides: readonly IAutoMovieMotionHumanPartDefaults[]) {
  return AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<"hold">({
      phases: [{ name: "hold", length: AutoMovieMotionHumanDefaults.number({ key: "cut.smooth" }), fixed: true }],
    }),
    base: { type: "entered", props: {} },
    parts: overrides.map((_, index) => ({ type: "input" as const, operation: "defaults" as const, index })),
    policy: {},
  })(average, { operands: overrides });
}

/** A default for an occurrence, as the variation compiler reads it. */
function value(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanDefault.IValue,
): IAutoMovieMotionHumanDefault.IValued {
  return requireMotionValue(AutoMovieMotionVariationCompiler.compile({ type: "default", props })(context));
}

function findEntry(
  predicate: (entry: IAutoMovieMotionHumanDefault.IEntry) => boolean,
): IAutoMovieMotionHumanDefault.IEntry {
  const entry = Object.values(AutoMovieMotionHumanDefaults.entries()).find(predicate);
  assert.ok(entry !== undefined);
  return entry;
}

describe("AutoMovieMotionHumanDefaults", () => {
  test("returns fresh copies of every default entry with its source metadata", () => {
    const first = AutoMovieMotionHumanDefaults.entries();
    const second = AutoMovieMotionHumanDefaults.entries();
    assert.notStrictEqual(first, second);
    assert.deepEqual(Object.keys(first), Object.keys(second));
    assert.ok(Object.keys(first).length > 0);
    for (const [key, entry] of Object.entries(first)) {
      assert.equal(entry.key, key);
      assert.ok(entry.unit.length >= 0);
      if (typeof entry.value === "number") assert.ok(Number.isFinite(entry.value));
      else assert.ok(Array.isArray(entry.value) && entry.value.length > 0);
      assert.ok(["derived", "cited", "provisional"].includes(entry.source.type));
    }
    const recourse = first["reach.recourse"];
    assert.ok(Array.isArray(recourse.value));
    assert.notStrictEqual(recourse, second["reach.recourse"]);
    assert.notStrictEqual(recourse.source, second["reach.recourse"].source);
    const expected: readonly string[] = second["reach.recourse"].value as readonly string[];
    (recourse as { value: readonly string[] }).value = ["step"];
    assert.deepEqual(AutoMovieMotionHumanDefaults.entries()["reach.recourse"].value, expected);
  });

  test("scales body and load defaults and reports the derivation", () => {
    const bodyScaled = findEntry(
      (entry) => entry.scaling?.type === "body" && typeof entry.value === "number",
    );
    const first = value(average, { key: bodyScaled.key });
    const second = value(tall, { key: bodyScaled.key });
    assert.equal(first.use.overridden, false);
    assert.equal(first.use.source.type, "derived");
    assert.ok(first.use.source.type === "derived" && first.use.source.from.includes(bodyScaled.key));
    const scaledAverage = (first.value as number) / average.body.measure.stature;
    const scaledTall = (second.value as number) / tall.body.measure.stature;
    assert.ok(Math.abs(scaledAverage - scaledTall) < 1e-9);
    assert.notEqual(first.value, second.value);

    const unscaled = findEntry(
      (candidate) => candidate.scaling === undefined && typeof candidate.value === "number",
    );
    const plain = value(average, { key: unscaled.key });
    const loaded = value(average, {
      key: unscaled.key,
      load: 50,
    });
    assert.deepEqual(loaded, plain);
    assert.equal(loaded.use.value, unscaled.value);
    assert.equal(loaded.use.unit, unscaled.unit);
    assert.equal(loaded.use.source.type, unscaled.source.type);
  });

  test("number and override declare a phase as long as a default, the latest override taking it with its citation", () => {
    const declared = AutoMovieMotionHumanDefaults.number({ key: "cut.smooth" });
    assert.deepEqual(declared, { type: "default", key: "cut.smooth" });
    const first = AutoMovieMotionHumanDefaults.override({
      overrides: [{ key: "cut.smooth", value: 1.25, citation: "first measurement" }],
    });
    assert.equal(first.type, "defaults");
    const second = AutoMovieMotionHumanDefaults.override({
      overrides: [{ key: "cut.smooth", value: 2.5, citation: "second measurement" }],
    });
    const plain: IAutoMovieMotionHumanPrepared = requireMotionValue(compileHold([]));
    // With no override the phase is the entry as the body reads it.
    assert.equal(plain.end, value(average, { key: "cut.smooth" }).value);
    assert.equal(requireMotionValue(compileHold([first])).end, 1.25);
    const latest: IAutoMovieMotionHumanPrepared = requireMotionValue(compileHold([first, second]));
    assert.equal(latest.end, 2.5);
    // The motion reports the value the phase read with the citation that justified it.
    assert.ok(
      latest.defaults.some((use) =>
        use.key === "cut.smooth" &&
        use.value === 2.5 &&
        use.overridden &&
        use.source.type === "cited" &&
        use.source.citation === "second measurement"),
      JSON.stringify(latest.defaults),
    );
  });

  test("override is refused through the compiler for an empty citation, a value of the wrong kind or sign and a repeated key", () => {
    const cases: readonly [IAutoMovieMotionHumanDefault.IOverrides, string][] = [
      [{ overrides: [{ key: "contact.point", value: 1, citation: " " }] }, "operands[0].props.overrides[0].citation"],
      [{ overrides: [{ key: "reach.recourse", value: 1, citation: "x" }] }, "operands[0].props.overrides[0].value"],
      [{ overrides: [{ key: "clearance.armSwing", value: -1, citation: "x" }] }, "operands[0].props.overrides[0].value"],
      [{ overrides: [
        { key: "contact.point", value: 0.001, citation: "x" },
        { key: "contact.point", value: 0.002, citation: "y" },
      ] }, "operands[0].props.overrides[1].key"],
    ];
    for (const [overrides, path] of cases) {
      const refused = compileHold([AutoMovieMotionHumanDefaults.override(overrides)]);
      assert.ok(!refused.success, path);
      assert.equal(refused.errors[0]?.path, path);
    }
    assert.ok(compileHold([AutoMovieMotionHumanDefaults.override({
      overrides: [{ key: "reach.recourse", value: ["step"], citation: "measured ladder" }],
    })]).success);
  });
});
