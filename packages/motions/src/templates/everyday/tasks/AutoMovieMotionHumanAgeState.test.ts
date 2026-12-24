import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAgeState as Age } from "./AutoMovieMotionHumanAgeState";

test("a hop leaves from a bent leg and lands onto a bent leg", () => {
  const mark = (z: number) => ({
    type: "world", transform: { position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }) as const;
  const play = Age.childPlayfulLocomotion({ ...Age.PLAYFUL.hop, foot: "right", marks: [mark(0.25), mark(0.5)] });
  const support = play.binding?.operands?.support;
  assert.ok(support?.type === "support");
  const { flights = [], keys = [] } = support.props;
  assert.deepEqual(flights, [{ start: "leave1", end: "land1" }, { start: "leave2", end: "land2" }]);
  for (const { start, end } of flights) {
    const leaves: number = keys.findIndex(({ time }) => time === start);
    assert.equal(keys[leaves - 1]!.posture, Age.PLAYFUL.hop.bent);
    assert.equal(keys[leaves + 1]!.time, end);
    assert.equal(keys[leaves + 2]!.posture, Age.PLAYFUL.hop.bent);
  }
});
