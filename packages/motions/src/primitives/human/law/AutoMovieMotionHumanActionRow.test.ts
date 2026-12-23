import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanActionRow } from "./AutoMovieMotionHumanActionRow";

test("a named row is its action under another name and in the same family", () => {
  for (const hold of [1, 2.5]) {
    const stand = AutoMovieMotionHumanEveryday.stand({ hold, settle: 0.2 });
    const row = AutoMovieMotionHumanActionRow.of("pause", stand);
    assert.equal(row.name, "pause");
    assert.equal(row.binding?.family, "stand");
    assert.equal(row.law, stand.law);
    assert.deepEqual(row.binding?.timing, stand.binding?.timing);
    assert.equal(stand.name, "stand", "the play that was given keeps its name");
    assert.deepEqual(AutoMovieMotionHumanActionRow.of("pause", stand), row);
    assert.deepEqual(structuredClone(row), row, "a row is data");
  }
});

test("a row of a row keeps the family its action declared", () => {
  const base = AutoMovieMotionHumanEveryday.stand({ hold: 1 });
  const guard = { ...base, binding: { ...base.binding, family: "guard" } };
  const play = AutoMovieMotionHumanActionRow.of("watchLong", AutoMovieMotionHumanActionRow.of("watch", guard));
  assert.equal(play.name, "watchLong");
  assert.equal(play.binding?.family, "guard");
  assert.equal(play.binding?.operands, base.binding?.operands);
});
