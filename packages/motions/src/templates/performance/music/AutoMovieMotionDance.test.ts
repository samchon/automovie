import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

useStageCompiler();

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

test("a step hands its authored times on and leaves their sum to the reader of the staging", (): void => {
  const { statements } = AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "leg", lift: 0.03, air: 0.2, closes: 0.4,
    steps: [{ name: "one", at: 1, side: "left", foot: { x: 0.2 } }, { name: "two", at: 2, side: "right", foot: { x: 0.2 }, air: 0.4 }],
  });
  const wanted = (id: string): unknown => {
    const moment = statements.find((statement) => statement.id === id);
    assert.ok(moment?.type === "instant" && moment.bounds !== undefined);
    return moment.bounds[0]!.prefers;
  };
  assert.deepEqual(wanted("off one"), { type: "sum", terms: [{ value: 1 }, { value: 0.2, factor: -1 }, { value: 0, factor: -1 }] });
  assert.deepEqual(wanted("off two"), { type: "sum", terms: [{ value: 2 }, { value: 0.4, factor: -1 }, { value: 1, factor: -1 }] });
  assert.deepEqual(wanted("two"), { type: "sum", terms: [{ value: 0.4, factor: 0.5 }] });
});

test("sway hands its passes to a cycle and names every beat and rise", (): void => {
  const lateral = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 3, ends: "far", closes: 0.4, aside: 0.05, sinks: 0.02 });
  const lateralCycle = findStatement(lateral, "way", "sways", "way", "pass");
  assert.ok(lateralCycle.type === "cycle");
  const bothBeats = { type: "sum", terms: [{ value: 0.5, factor: 2 }] };
  assert.deepEqual(lateralCycle.period, { least: bothBeats, most: bothBeats });
  assert.deepEqual(lateralCycle.until, { type: "passes", count: 3 });
  for (const name of ["still", "beat1", "up1", "beat8", "up8", "stood", "end"] as const) {
    assert.ok(lateral.statements.some((statement) => statement.type === "instant" && statement.id === name), `missing ${name}`);
  }

  const vertical = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 7, closes: 0.4, sinks: 0.03 });
  const verticalCycle = findStatement(vertical, "way", "sways", "way", "pass");
  assert.ok(verticalCycle.type === "cycle");
  assert.deepEqual(verticalCycle.period, { least: 0.5, most: 0.5 });
  assert.deepEqual(verticalCycle.until, { type: "passes", count: 7 });

  const still = AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 7, closes: 0.4 });
  const stillWay = findStatement(still, "way");
  assert.ok(stillWay.type === "group");
  assert.deepEqual(stillWay.statements.map(({ id }) => id), ["stands"]);
});

test("lowered sway cycle compiles and plays with zero missed statements", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const played = playActs({
    bodies: [body], declarations: [declaration],
    statements: [AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes: 1, ends: "far", closes: 0.4, aside: 0.04, trails: 0.2, sinks: 0.02 })],
  });
  const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
  assert.deepEqual(missed, []);
  assertNear(played.second("dances/beat1"), 0.6, "beat1");
  assertNear(played.second("dances/up1"), 0.85, "up1");
  assertNear(played.second("dances/beat2"), 1.1, "beat2");
  assertNear(played.second("dances/stood"), 2.75, "stood");
  assert.ok(played.frame("a", null, 0.6).position.x > 0.01, "hips sway left on beat1");
  assert.ok(played.frame("a", null, 1.1).position.x < -0.01, "hips sway right on beat2");
});

test("steps plays through the SDK covering by: scene, rises, hips, ball, closes: null, lift, order, and continuity", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const played = playActs({
    seconds: 1.8, bodies: [body], declarations: [declaration],
    statements: [AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes: null,
      steps: [
        { name: "one", at: 0.8, side: "left", foot: { x: 0.25, z: 0.1 }, hips: { x: 0.12, z: 0.05 }, rises: -0.04, ball: true },
        { name: "two", at: 1.5, side: "right", foot: { x: 0.25, z: 0.25 }, rises: 0.02, air: 0.4 },
      ],
    })],
  });
  for (const [name, second] of [["off one", 0.5], ["mid one", 0.65], ["one", 0.8], ["off two", 1.1], ["mid two", 1.3], ["two", 1.5], ["end", 1.5]] as const) {
    assertNear(played.second(`dances/${name}`), second, name);
  }
  assert.ok(played.frame("a", "leftSole", 0.65).position.y > 0.03, "swing foot clears lift at mid one");
  assert.ok(played.frame("a", "leftToePads", 0.8).position.x > 0.2, "ball step places toes at scene x");
  assert.ok(played.frame("a", null, 0.8).position.y < played.frame("a", null, 0).position.y - 0.01, "negative rises lowers hips on step one");
  // Continuity across step one join.
  const leftEdge = played.frame("a", null, 0.8, "left").position;
  const rightEdge = played.frame("a", null, 0.8).position;
  assertNear(Math.hypot(leftEdge.x - rightEdge.x, leftEdge.y - rightEdge.y, leftEdge.z - rightEdge.z), 0, "hip continuity at step join", 0.005);
});

test("sway observes aside, sinks, free, opens, and join continuity across entry, cycle, and tail", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const played = playActs({
    bodies: [body], declarations: [declaration],
    statements: [AutoMovieMotionDance.sway({
      id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, passes: 1, ends: "far", closes: 0.4, aside: 0.05, trails: 0.2, sinks: 0.04, free: ["leftToePads"],
    })],
  });
  assertNear(played.second("sways/still"), 0.4, "opens/2 sets still");
  assertNear(played.second("sways/beat1"), 0.8, "opens sets beat1");
  const restY: number = played.frame("a", null, 0).position.y;
  assert.ok(played.frame("a", null, 0.8).position.y < restY - 0.015, "sinks lowers hips on beat1");
  assert.ok(played.frame("a", null, 0.8).position.x > 0.02, "aside shifts hips left on odd beat");
  assert.ok(played.frame("a", null, 1.3).position.x < -0.02, "aside shifts hips right on even beat");
  for (const join of [0.8, 1.05, 1.3, 2.55]) {
    const l = played.frame("a", null, join, "left").position;
    const r = played.frame("a", null, join).position;
    assertNear(Math.hypot(l.x - r.x, l.y - r.y, l.z - r.z), 0, `continuity at ${join}`, 0.005);
  }
});
