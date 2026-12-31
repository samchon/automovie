import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sdkWalk } from "./sdkWalk.ts";
import { walkEdits } from "./walkEdits.ts";

const start = { type: "instant", id: "ready" } as const;
const held = { type: "held", value: 0 };
const at = (name: string) => ({ type: "instant", id: "@Passage/" + name });

test.each([1, 2])("isolate every SDK edit without moving unrelated actors for %i people", (count) => {
  const people = Array.from({ length: count }, (_, i) => "person-" + i);
  const stage = (distance: number): IAutoMovieStaging => ({
    id: "cast", type: "staging", clearance: null, gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { time: 0.001, distance: 0.001, angle: 0.5 },
    bodies: ["floor", ...people].map((id) => ({ id, rig: { type: "reference", target: "human", id } })),
    statements: [
      { type: "instant", id: start.id, at: { type: "second", second: 0 } },
      ...people.map((person, i) => sdkWalk({
        id: person + "Walks", person, from: start, at: { x: i * 1.5, z: 0 },
        metres: i === count - 1 ? distance : 1.25, steps: 4, seconds: 0.55, within: 0.005,
      })),
    ],
  });
  const staging = stage(1.25);
  const edits = walkEdits({ staging, edited: stage(1.3), declarations: [] });
  assert.deepEqual(staging, stage(1.25));
  assert.deepEqual(edits.distance, stage(1.3));
  assert.deepEqual(edits.insert.statements.slice(2), staging.statements.slice(1));
  assert.equal(edits.insert.statements[1]!.id, "unrelated");
  if (count === 1) assert.equal(edits.reverse, undefined);
  else {
    assert(edits.reverse);
    assert.equal(edits.reverse.bodies[1]?.id, "person-1");
    assert.equal(edits.reverse.statements[1]?.id, "person-1Walks");
  }
  const touches = (input: IAutoMovieStaging) => {
    const group = input.statements.at(-1)!;
    assert(group.type === "group");
    assert.equal(group.statements.filter((s) => /^(off|mid|land)\d+$|^stands$/u.test(s.id)).length, 13);
    const way = group.statements.find((s) => s.id === "way");
    assert(way?.type === "group");
    return way.statements.filter((s) => s.type === "relation");
  };
  const before = touches(staging);
  const after = touches(edits.mark);
  assert.deepEqual(after.filter((t, i) => t !== before[i]).map((t) => t.id), ["touch5"]);
  for (const [i, touch] of [before[5]!, after[5]!].entries()) {
    assert(touch.a.type === "offset" && touch.a.from.type === "offset");
    assert.equal(touch.a.from.by.position.z, 2 * (1.25 / 3) + i * 0.02);
  }
  if (count === 2) assert.equal(edits.mark.statements[1], staging.statements[1]);
});

function walk(person: string, x: number, metres: number) {
  const group = sdkWalk({
    id: person + "Walks", person, from: start, at: { x, z: 0 },
    metres, steps: 4, seconds: 0.55, within: 0.005,
  });
  const way = group.statements.find((item) => item.id === "way");
  assert(way?.type === "group");
  return {
    moments: group.statements.filter((item) => item.type === "instant"),
    contacts: way.statements.filter((item) => item.type === "relation"),
    goals: way.statements.filter((item) => item.type === "goal"),
  };
}

test.each([
  { person: "first", x: 0, metres: 1.25 },
  { person: "beside", x: 1.5, metres: 1.25 },
  { person: "edited", x: 1.5, metres: 1.3 },
])("SDK walk keeps every bearing through each sole to toe transfer for $person", ({ person, x, metres }) => {
  const { contacts, goals } = walk(person, x, metres);
  assert.equal(contacts.length, 9);
  assert.deepEqual(contacts[0]!.during.to, at("off1"));
  for (const [index, side, lands, mid, off] of [
    [1, "right", "begin", "mid1", "off2"],
    [3, "left", "land1", "mid2", "off3"],
    [5, "right", "land2", "mid3", "off4"],
  ] as const) {
    const sole = contacts[index]!;
    const pads = contacts[index + 1]!;
    const transfer = { type: "instant", id: person + "Walks/" + mid };
    assert.deepEqual(sole.during, { type: "interval", from: at(lands), to: transfer });
    assert.deepEqual(pads.during, { type: "interval", from: transfer, to: at(off) });
    assert.deepEqual(pads.begin?.approach?.from, at(lands));
    assert(pads.b.type === "offset");
    assert.deepEqual(pads.b.from, { type: "body", body: person, frame: side + "ToePads" });
    for (const key of ["x", "z", "turnY"] as const)
      assert.deepEqual(pads.hold?.[key], { type: "kept", at: transfer });
    assert.deepEqual(pads.hold?.y, held);
    assert.deepEqual(pads.hold?.turnZ, held);
    assert.deepEqual(pads.hold?.turnX, { type: "bounded", least: -10, most: 10 });
  }
  for (const index of [3, 5, 7, 8]) {
    const sole = contacts[index]!;
    for (const axis of ["x", "y", "z", "turnX", "turnZ"] as const)
      assert.deepEqual(sole.hold?.[axis], held);
    if (index >= 7) {
      assert.equal(sole.during.to, null);
      assert(sole.a.type === "offset" && sole.a.from.type === "offset");
      assert.deepEqual(sole.a.from.by.position, { x, y: 0, z: metres });
    }
  }
  const load = goals.find((goal) => goal.aim.type === "frame" && goal.aim.frame.type === "mass");
  assert(load?.aim.type === "frame" && load.aim.in.type === "offset");
  assert.deepEqual(load.aim.frame, { type: "mass", bodies: [person] });
  assert.deepEqual(load.aim.in.from, { type: "body", body: person, frame: "rightSole" });
  assert.deepEqual(load.when, { type: "moment", at: at("off1") });
  assert.deepEqual(load.approach?.from, at("begin"));
  assert.deepEqual(load.aim.hold?.x, held);
  assert.deepEqual(load.aim.hold?.z, held);
  assert.deepEqual(load.aim.hold?.y, { type: "open" });
});

test("SDK walk takes each swing from its release and preserves the clock and final hip tolerance on edit", () => {
  const original = walk("walker", 0, 1.25);
  const edited = walk("walker", 0, 1.3);
  assert.deepEqual(original.moments, edited.moments);
  for (const { goals } of [original, edited]) {
    for (const [name, off] of [["named1At1", "off1"], ["named1At4", "off2"], ["named1At7", "off3"], ["named1At10", "off4"]] as const)
      assert.deepEqual(goals.find((goal) => goal.id === name)?.approach?.from, at(off));
    const rise = goals.find((goal) => goal.id === "named0At12");
    assert(rise?.aim.type === "frame" && rise.aim.in.type === "held");
    assert.deepEqual(rise.aim.in.at, start);
    const finish = goals.find((goal) => goal.id === "rootAt12");
    assert(finish?.aim.type === "frame");
    assert.deepEqual(finish.aim.tolerance, { distance: 0.005, angle: 8 });
  }
});
