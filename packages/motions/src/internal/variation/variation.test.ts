import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../statement/at";
import { between } from "./between";
import { drawnOff } from "./drawnOff";
import { offMoment } from "./offMoment";
import { offTarget } from "./offTarget";

describe("Deviations of a body and of an occasion", (): void => {
  test("both together have the stated variance", (): void => {
    const parts = (["body", "occurrence"] as const).map((per) => drawnOff(0.03, per, "miss"));
    assert.ok(Math.abs(parts.reduce((sum, { deviation }) => sum + deviation ** 2, 0) - 0.03 ** 2) < 1e-12);
    for (const { mean, most, deviation } of parts) assert.deepEqual([mean, most], [0, 2 * deviation]);
  });

  test("a place is missed along the stated axes alone", (): void => {
    const missed = offTarget({ type: "world" }, { x: 0.01, z: 0.02 }, "mark");
    assert.deepEqual(missed.shift, { x: drawnOff(0.01, "occurrence", "mark x"), z: drawnOff(0.02, "occurrence", "mark z") });
    assert.ok(missed.from.type === "offset");
    assert.deepEqual(missed.from.shift, { x: drawnOff(0.01, "body", "mark x"), z: drawnOff(0.02, "body", "mark z") });
    assert.deepEqual(missed.from.from, { type: "world" });
  });

  test("a moment follows the plan through its habit", (): void => {
    const [habit, moment] = offMoment("late", at("planned"), 0.02, "beat");
    assert.deepEqual(habit.bounds?.map(({ after }) => after), [at("planned")]);
    assert.deepEqual([moment.id, moment.bounds?.map(({ after }) => after)], ["late", [at(habit.id)]]);
    // One draw is both bounds, so the moment is exact.
    for (const { bounds } of [habit, moment]) for (const { least, most } of bounds ?? []) assert.deepEqual(least, most);
  });

  test("two sets are mixed evenly", (): void => {
    const [one, other] = [{ place: 0.02, time: 0.05 }, { place: 0.01, time: 0.01 }];
    assert.deepEqual([between(one, other, 0), between(one, other, 1)], [one, other]);
    const middle = between(one, other, 0.5);
    assert.ok(Math.abs(middle.place - 0.015) < 1e-12 && Math.abs(middle.time - 0.03) < 1e-12);
  });
});
