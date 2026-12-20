import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanTasks } from "./AutoMovieMotionHumanTasks";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.performance.test.ts",
  line: 16, column: 10,
};

function response(kind: "supine" | "prone", depth: number) {
  return motionSession().motion.prepare({
    type: "performance", location, id: "compression",
    props: [{ id: "press", location, frame: movementRig.ORIGIN, points: {} }],
    performers: [humanPerformer(location, "patient", [
      AutoMovieMotionHumanFloor.lieDown({ kind, from: "standing", stage: 1.2, hold: 1 }),
      AutoMovieMotionHumanTasks.cprChestResponse({
        by: { type: "root", entity: "press" }, depth, seconds: 1.25,
      }),
    ])],
  }, { frames: [{ type: "site", performer: "patient", path: ["sternum"] }] });
}

test("a supine chest response keeps the back supported throughout the compression window", () => {
  const result = response("supine", 0.025);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const [down, chest] = reader.actions;
  assert.ok(down && chest);
  assert.equal(chest.entryBase, "lying");
  assert.equal(chest.entry, down.interval.end);
  assert.equal(chest.instants.find((cue) => cue.name === "compressionWindow")?.filmSecond, chest.entry);
  assert.equal(chest.interval.end, chest.entry + 1.25);
  assert.ok(reader.contacts.some((contact) =>
    contact.performer === "patient" && contact.part === "back" && contact.kind === "lie" &&
    contact.start <= chest.entry && contact.end >= chest.interval.end,
  ));
  for (const second of [chest.entry, chest.interval.end])
    assert.ok(readPerformance(reader, second).performers[0]?.frames[0]);
});

test("chest support cannot substitute for back support on a lying entry", () => {
  const result = response("prone", 0.025);
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.kind === "base" &&
    finding.value === "back" && finding.path.includes("bearing")), JSON.stringify(result.errors));
});

test("back support does not authorize a zero compression depth", () => {
  const result = response("supine", 0);
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.kind === "parameter" &&
    finding.path.includes("depth")), JSON.stringify(result.errors));
});
