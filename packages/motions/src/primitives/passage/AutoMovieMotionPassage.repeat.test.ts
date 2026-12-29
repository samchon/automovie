import type { IAutoMovieStagingGroup } from "@automovie/interface";
import { AutoMovieKinematicsMomentTimes, AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { readStillRigs } from "../../internal/test/matrix/readStillRigs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { findStatement } from "../../internal/test/staging/findStatement";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";

/** Read names in the actual cycle scopes and solve the declared clock without solving a pose. */
function schedule(act: IAutoMovieStagingGroup) {
  const bodies = [
    placeReacher({ id: "arm", length: 0.4, at: ORIGIN }),
    placeBox({ id: "table", at: ORIGIN, half: { x: 0.5, y: 0.1, z: 0.5 }, mass: null }),
  ];
  const read = AutoMovieKinematicsStagingReading.read({
    rigs: readStillRigs(bodies.map((body) => ({ body }))),
    staging: {
      type: "staging", id: "cycle", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, report: [],
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, bodies,
      statements: [{ type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } }, act],
      end: { type: "instant", id: `${act.id}/end` },
    },
  });
  if (!read.success) assert.fail(JSON.stringify(read.errors));
  const { moments, durations, statements } = read.value;
  const times = AutoMovieKinematicsMomentTimes.solve({ moments, durations, events: [], cuts: [], wanted: [], tolerance: 0.001 });
  if (!times.success) assert.fail(JSON.stringify(times.errors));
  const { seconds } = times.value;
  return (id: string) => statements.filter(({ statement }) => statement.id === id)
    .map(({ from, to }) => [seconds[from]!, seconds[to]!] as const);
}

const common = { id: "repeat", from: STAGE_START, period: { least: 1, most: 1 }, count: 2 };

test.each([0, 0.25])("contacts and support across a pass end at phase %s", (phase) => {
  const tip = onPart("arm", "tip");
  const edge = { over: 0, clear: 0 };
  for (const span of [
    { from: 0.8, to: 1.2 }, { from: 1.6, to: 2.4, of: 2 }, { from: 0.8, to: sum(1, 0.2) },
  ]) {
    const contact = { ...span, a: onPart("table", "top"), b: tip, begin: edge, end: edge, sets: null };
    const passage = schedule(AutoMovieMotionPassage.repeat({
      ...common,
      parts: [{
        id: "part", phase, positions: [], contacts: [contact], joints: [],
        balanced: [{ ...span, bodies: ["arm"] }],
      }],
    }));
    const check = (times: ReturnType<ReturnType<typeof schedule>>) => {
      assert.equal(times.length, 2);
      for (const [pass, [from, to]] of times.entries()) {
        assertNear(from, phase + pass + 0.8, "touch", 1e-9);
        assertNear(to, phase + (pass ? 2 : 1.2), "release", 1e-9);
      }
    };
    check(passage("partTouch0"));
    check(passage("partBalance0"));
    if (phase === 0) {
      const reach = schedule(AutoMovieMotionReach.repeat({
        ...common, touches: [contact],
        places: [{ end: tip, target: worldAt(ORIGIN), share: 0.5, sets: null }],
      }));
      check(reach("touch0"));
    }
  }
});

test("two pass numbers that spell the same alias are reported by the compiler instead of renamed", () => {
  const bodies = [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })];
  const act = AutoMovieMotionPassage.repeat({
    ...common, count: 12, parts: [{
      id: "voice", phase: 0, contacts: [], joints: [],
      positions: ["low", "low1"].map((name, i) => ({
        name, share: i ? 1 : 0.5, named: [], root: null,
        bends: [{ coordinate: { body: "arm", of: "lift" }, value: i ? 20 : 10 }],
      })),
    }],
  });
  const read = AutoMovieKinematicsStagingReading.read({
    rigs: readStillRigs(bodies.map((body) => ({ body }))),
    staging: {
      type: "staging", id: "cycle", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, report: [],
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, bodies,
      statements: [{ type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } }, act],
      end: { type: "instant", id: `${act.id}/end` },
    },
  });
  assert.equal(read.success, false);
  assert.ok(read.errors.some(({ reason, path }) => reason.includes("low11") || path.includes("low11")), JSON.stringify(read.errors));
});

test("overlap belongs to one part and only to joins within its pass", () => {
  const share = sum(0.05, 0.1);
  const part = (id: string, overlap: number | typeof share) => ({
    id, phase: 0, contacts: [], joints: [], overlap,
    positions: [0.25, 0.5, 1].map((at, i) => ({
      name: id + i, share: at, root: null, named: [],
      bends: [{ coordinate: { body: id, of: "bend" }, value: -20 }],
    })),
  });
  const act = AutoMovieMotionPassage.repeat({ ...common, parts: [part("arm", share), part("other", 0)] });
  const { members } = findStatement(act, "way/pass", "cycle");
  for (const [index, member] of members.entries()) {
    const goals = member.statements.filter((s) => s.type === "goal");
    assert.equal(goals.length, 3);
    assert.equal(goals[0]!.approach?.overlap, undefined);
    for (const goal of goals.slice(1)) assert.deepEqual(goal.approach?.overlap, index === 0 ? share : 0);
  }
});

test.each([1, 32, 64])("every wish of a position sets out where the one before is left, and %i written axes are never compared", (count) => {
  let reads = 0;
  const bends = Array.from({ length: count }, (_, i) => ({
    coordinate: { body: "arm", get of() { ++reads; return `hinge${i}`; } }, value: 1,
  }));
  const root = (id: string) => ({
    frame: onPart(id), in: worldAt(ORIGIN), place: { x: 0 }, spread: { distance: 0.001, angle: 0.5 },
  });
  const act = AutoMovieMotionPassage.repeat({
    ...common, parts: [{
      id: "voice", phase: 0, contacts: [], joints: [],
      positions: [
        { name: "first", share: 0.5, root: root("arm"), named: [], bends },
        { name: "second", share: 1, root: root("other"), named: [], bends: [...bends].reverse() },
      ],
    }],
  });
  const { statements } = findStatement(act, "way/pass", "cycle").members[0]!;
  // The shared axes and the root of another frame alike: the overlap concerns the joints that both lead.
  for (const [name, approach] of [
    ["first", { from: { type: "instant", id: "@Passage/voiceLeft1", later: -1 } }],
    ["second", { from: { type: "instant", id: "@Passage/voiceLeft0" }, overlap: 0.2 }],
  ] as const) {
    const goals = statements.flatMap((one) => one.type === "goal" && one.id.endsWith(name) ? [one] : []);
    assert.equal(goals.length, count + 1);
    for (const goal of goals) assert.deepEqual(goal.approach, approach, goal.id);
  }
  assert.equal(reads, 0, "references read");
});
