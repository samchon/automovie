import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { ORIGIN } from "../../statement/ORIGIN";
import { STAGE_START } from "./STAGE_START";
import { assertMissed } from "./assertMissed";
import { assertNear } from "./assertNear";
import { drawActs } from "./drawActs";
import { placeReacher } from "./placeReacher";

test.each([8, 16])("a missed bend cannot stand in for a met turn or a missing distance on %i arms", (count) => {
  const move = (body: string, id: string, of: string, value: number) => AutoMovieMotionPosture.play({
    id, from: STAGE_START, body, pace: { type: "keyed" },
    keys: [{ when: 1, values: [{ of, value }] }],
  });
  const bodies = Array.from({ length: count }, (_, i) =>
    placeReacher({ id: "arm" + i, length: 0.4, at: { ...ORIGIN, x: 2 * i } }));
  const result = drawActs({
    seconds: 1.2, bodies,
    statements: [move("arm0", "bends", "bend", 40), ...bodies.map(({ id }) => move(id, "turns" + id, "turn", 30))],
  });
  assertNear(result.played.value("arm0", "bend", 1), -5, "bend limit", 0.5);
  assertMissed(result, "deg", "bends/way/plays");
  for (const { id } of bodies) {
    assertNear(result.played.value(id, "turn", 1), 30, "turn", 0.5);
    assert.throws(() => assertMissed(result, "deg", `turns${id}/way/plays`), /Expected a miss in deg at turns/);
  }
  assert.throws(() => assertMissed(result, "m", "bends/way/plays"), /Expected a miss in m at bends/);
});
