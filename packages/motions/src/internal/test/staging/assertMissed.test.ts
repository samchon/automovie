import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { ORIGIN } from "../../statement/ORIGIN";
import { STAGE_START } from "./STAGE_START";
import { assertMissed } from "./assertMissed";
import { assertNear } from "./assertNear";
import { assertOnlyMissed, drawForMisses } from "./assertOnlyMissed";
import { placeReacher } from "./placeReacher";

test.each([8, 16])("a missed bend cannot stand in for a met turn or a missing distance on %i arms", (count) => {
  const move = (body: string, id: string, of: string, value: number) => AutoMovieMotionPosture.play({
    id, from: STAGE_START, body, pace: { type: "keyed" },
    keys: [{ when: 1, values: [{ of, value }] }],
  });
  const bodies = Array.from({ length: count }, (_, i) =>
    placeReacher({ id: "arm" + i, length: 0.4, at: { ...ORIGIN, x: 2 * i } }));
  const result = drawForMisses({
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
  // The exact check passes for the single intended statement and rejects an unrelated miss.
  assertOnlyMissed(result, "deg", "error", "bends/way/plays");
  const extra = drawForMisses({
    seconds: 1.2, bodies,
    statements: [move("arm0", "bends", "bend", 40), move("arm1", "over", "turn", 200)],
  });
  assert.throws(() => assertOnlyMissed(extra, "deg", "error", "bends/way/plays"), /missed statements/);
  assert.throws(() => assertOnlyMissed(result, "m", "error", "bends/way/plays"), /unit of answer/);
});

test("the exact missed check rejects missing, wrong and additional findings", () => {
  const result = drawForMisses({
    seconds: 1.2,
    bodies: [placeReacher({ id: "one", length: 0.4, at: ORIGIN }),
      placeReacher({ id: "two", length: 0.4, at: { ...ORIGIN, x: 2 } })],
    statements: ["one", "two"].map((body) => AutoMovieMotionPosture.play({
      id: body, from: STAGE_START, body, pace: { type: "keyed" },
      keys: [{ when: 1, values: [{ of: "bend", value: 40 }] }],
    })),
  });
  const paths = ["one/way/plays", "two/way/plays"] as const;
  const check = (changed: typeof result) => assertOnlyMissed(changed, "deg", "error", ...paths);
  check(result);
  const altered = result.played.report.statements.map((row) =>
    row.statement.path.join("/") === paths[1] ? { ...row, statement: { ...row.statement, passes: [1] } } : row);
  assert.throws(() => check({ ...result, played: { ...result.played,
    report: { ...result.played.report, statements: altered },
  } }), /unexpected pass/);
  const [first, second] = result.errors;
  assert.ok(first && second);
  assert.throws(() => check({ ...result, errors: [{ ...first, path: second.path }, second] }), /finding path/);
  assert.throws(() => check({ ...result, errors: [{ ...first, segments: second.segments }, second] }), /finding segments/);
  assert.throws(() => check({ ...result, errors: [] }), /count/);
  assert.throws(() => check({ ...result, errors: [second, first] }), /subject/);
  assert.throws(() => check({ ...result, errors: [first, second, second] }), /count/);
  assert.throws(() => check({ ...result, warnings: [{ ...first, severity: "warning" }] }), /unexpected warnings/);
  assert.throws(() => check({ ...result, errors: [
    { ...first, reason: first.reason.replace(paths[0], paths[0] + "/bad") }, second,
  ] }), /subject/);
  assert.throws(() => assertOnlyMissed(result, "deg", "error", paths[1], paths[0]), /missed statements/);
  for (const value of [0, NaN, Infinity]) {
    const statements = result.played.report.statements.map((row) => ({
      ...row, answers: row.answers.map((answer) => {
        const { outcome } = answer;
        return outcome.type === "nearest" || outcome.type === "impossible"
          ? { ...answer, outcome: { ...outcome, remains: { ...outcome.remains, value } } }
          : answer;
      }),
    }));
    assert.throws(() => check({ ...result, played: { ...result.played,
      report: { ...result.played.report, statements },
    } }), /residual of answer/);
  }
});
