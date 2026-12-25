import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../internal/statement/at";
import { betweenSkill } from "../../internal/variation/betweenSkill";
import { drawnOff } from "../../internal/variation/drawnOff";
import { AutoMovieMotionVariation } from "./AutoMovieMotionVariation";

describe("Deviations of a body and of an occasion", (): void => {
  test("both together have the stated variance", (): void => {
    const variance = [drawnOff(0.03, 0.3, "body", "miss", 2), drawnOff(0.03, 0.7, "occurrence", "miss", 2)].reduce((sum: number, drawn) => {
      assert.ok(typeof drawn === "object" && drawn.type === "drawn" && drawn.law === "normal");
      assert.equal(drawn.most, 2 * drawn.deviation);
      return sum + drawn.deviation ** 2;
    }, 0);
    assert.ok(Math.abs(variance - 0.03 ** 2) < 1e-12);
    assert.equal(drawnOff(0.03, 0, "body", "miss", 2), 0);
    const wide = drawnOff(0.03, 1, "body", "miss", 3);
    assert.ok(typeof wide === "object" && wide.type === "drawn" && wide.law === "normal");
    assert.ok(typeof wide.most === "number" && Math.abs(wide.most - 3 * wide.deviation) < 1e-12);
  });

  test("a place is missed along the stated axes alone", (): void => {
    const missed = AutoMovieMotionVariation.offPlace({ target: { type: "world" }, by: { x: 0.01, z: 0.02 }, habit: 0.5, key: "mark", cut: 2 });
    assert.ok(missed.type === "offset" && missed.from.type === "offset");
    assert.deepEqual(missed.shift, { x: drawnOff(0.01, 0.5, "occurrence", "mark x", 2), z: drawnOff(0.02, 0.5, "occurrence", "mark z", 2) });
    assert.deepEqual(missed.from.shift, { x: drawnOff(0.01, 0.5, "body", "mark x", 2), z: drawnOff(0.02, 0.5, "body", "mark z", 2) });
    assert.deepEqual(missed.from.from, { type: "world" });
  });

  test("a moment follows the plan through its habit", (): void => {
    const [habit, moment] = AutoMovieMotionVariation.offMoment({ id: "late", planned: at("planned"), by: 0.02, habit: 0.5, key: "beat", cut: 2 });
    assert.deepEqual(habit.bounds?.map(({ after }) => after), [at("planned")]);
    assert.deepEqual([moment.id, moment.bounds?.map(({ after }) => after)], ["late", [at(habit.id)]]);
    // One draw is both bounds, so the moment is exact.
    for (const { bounds } of [habit, moment]) for (const { least, most } of bounds ?? []) assert.deepEqual(least, most);
  });

  test("two sets are mixed evenly", (): void => {
    const [one, other] = [{ place: 0.02, time: 0.05 }, { place: 0.01, time: 0.01 }];
    assert.deepEqual([betweenSkill(one, other, 0), betweenSkill(one, other, 1)], [one, other]);
    const middle = betweenSkill(one, other, 0.5);
    assert.ok(Math.abs(middle.place - 0.015) < 1e-12 && Math.abs(middle.time - 0.03) < 1e-12);
  });
});
