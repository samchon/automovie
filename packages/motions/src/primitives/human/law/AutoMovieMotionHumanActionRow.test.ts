import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanActionRow } from "./AutoMovieMotionHumanActionRow";

test("a row fixes the owner's parameters once and retains the original family", () => {
  const seen: object[] = [];
  const stand = AutoMovieMotionHumanActionRow.of<{ hold: number }, { settle: number }>(
    "pause",
    (props: { hold: number; settle: number }) => {
      seen.push(props);
      return AutoMovieMotionHumanEveryday.stand(props);
    },
    { settle: 0.2 },
  );
  const input = { hold: 1, settle: 0.8 };
  const play = stand(input);
  assert.equal(play.name, "pause");
  assert.equal(play.binding?.family, "stand");
  assert.deepEqual(seen, [{ hold: 1, settle: 0.2 }]);
  assert.deepEqual(play.binding?.timing?.phases[0]?.length, 0.2);
  assert.deepEqual(play.binding?.timing?.phases[1]?.length, { type: "at", time: 1 });
});

test("a new name keeps the owner's declared family, policy and support demands", () => {
  const base = AutoMovieMotionHumanEveryday.stand({ hold: 1 });
  const row = AutoMovieMotionHumanActionRow.of(
    "watch",
    () => ({ ...base, binding: { ...base.binding, family: "guard" } }),
    {},
  );
  const play = row({});
  assert.equal(play.binding?.family, "guard");
  assert.equal(play.law, base.law);
  assert.equal(play.binding?.operands, base.binding?.operands);
  assert.deepEqual(structuredClone(play), play);
});
