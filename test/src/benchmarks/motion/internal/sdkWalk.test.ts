import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sdkFrames } from "./sdkFrames.ts";
import { sdkWalk } from "./sdkWalk.ts";
import { walkEdits } from "./walkEdits.ts";

const start = { type: "instant", id: "ready" } as const;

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
  const swingLift = (input: IAutoMovieStaging): number => {
    const group = input.statements.at(-1)!;
    assert(group.type === "group" && group.phasePose !== undefined);
    const mid = group.phasePose.repeat.cycle[0]!.keys.find((key) => key.name === "mid");
    const swing = mid?.targets?.find((target) => target.mode === "swing");
    assert(swing && typeof swing.lift === "number");
    return swing.lift;
  };
  assert.equal(swingLift(staging), 0.08);
  assert.equal(swingLift(edits.mark), 0.1);
  if (count === 2) assert.equal(edits.mark.statements[1], staging.statements[1]);
});

test.each([
  { person: "first", x: 0, metres: 1.25 },
  { person: "beside", x: 1.5, metres: 1.25 },
  { person: "edited", x: 1.5, metres: 1.3 },
])("SDK walk emits pure animator phasePose with zero balance or mass statements for $person", ({ person, x, metres }) => {
  const group = sdkWalk({
    id: person + "Walks", person, from: start, at: { x, z: 0 },
    metres, steps: 4, seconds: 0.55, within: 0.005,
  });
  assert.equal(group.type, "group");
  assert.equal(group.id, person + "Walks");
  assert.ok(group.phasePose !== undefined);
  const { phasePose } = group;
  assert.equal(phasePose.body, person);
  assert.equal(phasePose.travel, metres);
  assert.equal(phasePose.repeat.count, 4);
  assert.equal(phasePose.duration, 2.5);
  assert.equal(phasePose.chains?.length, 2);
  assert.deepEqual(
    phasePose.chains?.map((chain) => [chain.upper, chain.bend, chain.end, chain.sites]),
    [
      ["leftUpperLeg", "leftLowerLeg", "leftFoot", ["leftSole"]],
      ["rightUpperLeg", "rightLowerLeg", "rightFoot", ["rightSole"]],
    ],
  );
  assert.equal(phasePose.settle?.keys[0]?.name, "settled");
  // Zero physics/balance/mass-over-sole statements emitted in the group.
  const serialized = JSON.stringify(group);
  assert.equal(serialized.includes('"type":"support"'), false);
  assert.equal(serialized.includes('"type":"mass"'), false);
  assert.equal(serialized.includes('"balanced"'), false);
});

test("SDK walk forwards optional moving support frame and preserves beat count on distance edit", () => {
  const support = sdkFrames.on("deck", "top");
  const original = sdkWalk({
    id: "walkerWalks", person: "walker", from: start, at: { x: 0, z: 0 },
    metres: 1.25, steps: 4, seconds: 0.55, within: 0.005, support,
  });
  const edited = sdkWalk({
    id: "walkerWalks", person: "walker", from: start, at: { x: 0, z: 0 },
    metres: 1.3, steps: 4, seconds: 0.55, within: 0.005, support,
  });
  assert.deepEqual(original.phasePose?.support, support);
  assert.equal(original.phasePose?.duration, edited.phasePose?.duration);
  assert.equal(original.phasePose?.repeat.count, edited.phasePose?.repeat.count);
  assert.equal(original.phasePose?.travel, 1.25);
  assert.equal(edited.phasePose?.travel, 1.3);
});
