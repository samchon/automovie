import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanDefaults,
} from "../../../../index";

let average: IAutoMovieMotionHumanActionContext;
let tall: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  average = motionActionContext(await humanFixtureBody("m-average"), {});
  tall = motionActionContext(await humanFixtureBody("m-tall"), {});
});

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
    const first = AutoMovieMotionHumanDefaults.value(average, { key: bodyScaled.key });
    const second = AutoMovieMotionHumanDefaults.value(tall, { key: bodyScaled.key });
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
    const plain = AutoMovieMotionHumanDefaults.value(average, { key: unscaled.key });
    const loaded = AutoMovieMotionHumanDefaults.value(average, {
      key: unscaled.key,
      load: 50,
    });
    assert.deepEqual(loaded, plain);
    assert.equal(loaded.use.value, unscaled.value);
    assert.equal(loaded.use.unit, unscaled.unit);
    assert.equal(loaded.use.source.type, unscaled.source.type);
  });

  test("applies the latest override part over scaling and reports its citation", () => {
    const entry = findEntry((candidate) => typeof candidate.value === "number");
    const first = requireMotionValue(AutoMovieMotionHumanDefaults.override(average, {
      overrides: [{ key: entry.key, value: 1.25, citation: "first measurement" }],
    }));
    const second = requireMotionValue(AutoMovieMotionHumanDefaults.override(average, {
      overrides: [{ key: entry.key, value: 2.5, citation: "second measurement" }],
    }));
    const beneath: IAutoMovieMotionHumanActionContext = {
      ...average,
      beneath: [first, second],
    };
    const read = AutoMovieMotionHumanDefaults.value(beneath, { key: entry.key });
    assert.equal(read.value, 2.5);
    assert.deepEqual(read.use.source, { type: "cited", citation: "second measurement" });
    assert.equal(read.use.overridden, true);
    const single: IAutoMovieMotionHumanActionContext = { ...average, beneath: [first] };
    assert.equal(
      AutoMovieMotionHumanDefaults.number(single, {
        key: entry.key as IAutoMovieMotionHumanDefault.INumericValue["key"],
      }).value,
      1.25,
    );
  });

  test("declares overrides as a compiler operand and refuses malformed overrides", () => {
    const declared = AutoMovieMotionHumanDefaults.override({
      overrides: [{ key: "cut.smooth", value: 0.4, citation: "measured point" }],
    });
    const prepare = AutoMovieMotionCompiler.human<"hold">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [{
            name: "hold",
            length: AutoMovieMotionHumanDefaults.number({ key: "cut.smooth" }),
            fixed: true,
          }],
        },
      },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "defaults", index: 0 }],
      policy: {},
    });
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepare(average, { operands: [declared] }),
    );
    assert.equal(motion.end, 0.4);

    const cases: readonly [IAutoMovieMotionHumanDefault.IOverrides, string][] = [
      [{ overrides: [{ key: "missing.default" as never, value: 1, citation: "x" }] }, "override.props.overrides[0].key"],
      [{ overrides: [{ key: "contact.point", value: 1, citation: " " }] }, "override.props.overrides[0].citation"],
      [{ overrides: [{ key: "contact.point", value: Number.NaN, citation: "x" }] }, "override.props.overrides[0].value"],
      [{ overrides: [{ key: "reach.recourse", value: 1, citation: "x" }] }, "override.props.overrides[0].value"],
      [{ overrides: [{ key: "clearance.armSwing", value: -1, citation: "x" }] }, "override.props.overrides[0].value"],
      [{ overrides: [
        { key: "contact.point", value: 0.001, citation: "x" },
        { key: "contact.point", value: 0.002, citation: "y" },
      ] }, "override.props.overrides[1].key"],
    ];
    for (const [overrides, path] of cases) {
      const refused = AutoMovieMotionHumanDefaults.override(average, overrides);
      assert.ok(!refused.success, path);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
    assert.ok(AutoMovieMotionHumanDefaults.override(average, {
      overrides: [{ key: "reach.recourse", value: ["step"], citation: "measured ladder" }],
    }).success);
  });
});
