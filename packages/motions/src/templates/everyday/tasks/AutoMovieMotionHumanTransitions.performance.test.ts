import type { IAutoMovieCompilerLocation, IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanRitual } from "./AutoMovieMotionHumanRitual";
import { AutoMovieMotionHumanSeatedTransitions } from "./AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanStandingTransitions } from "./AutoMovieMotionHumanStandingTransitions";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTransitions.performance.test.ts",
  line: 25, column: 18,
};

function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  const anchor = action.instants.find((item) => item.name === name);
  assert.ok(anchor, name);
  return anchor.filmSecond;
}

test("a genuflection rises immediately and the next kneel holds before returning to both feet", () => {
  const course = {
    step: 0.5, lower: 0.5, settle: 0.5,
    posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
  };
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "kneeling", location,
    performers: [humanPerformer(location, "actor", [
      AutoMovieMotionHumanRitual.genuflect(course),
      AutoMovieMotionHumanStandingTransitions.kneelBriefly({ ...course, kind: "one", knee: "right", hold: 1 }),
    ])],
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const [first, next] = reader.actions;
  assert.ok(first && next);
  assert.equal(next.entry, first.interval.end);
  assert.equal(cue(first, "kneeOff"), cue(first, "settled"));
  assert.equal(cue(next, "kneeOff") - cue(next, "settled"), 1);
  for (const action of [next, first]) {
    const settled = cue(action, "settled");
    assert.ok(cue(action, "kneeContact") <= settled);
    assert.equal(cue(action, "stood"), action.interval.end);
    assert.equal(action.exitBase, "standing");
    assert.ok(reader.contacts.some((contact) =>
      contact.action === action.action && contact.region === "kneeRight" &&
      contact.kind === "bear" && contact.support.kind === "ground" &&
      contact.start <= settled && contact.end >= settled,
    ));
    for (const part of ["leftFoot", "rightFoot"])
      assert.ok(reader.contacts.some((contact) =>
        contact.action === action.action && contact.part === part &&
        contact.kind === "plant" && contact.end === action.interval.end,
      ));
    readPerformance(reader, settled);
  }
});

test("a seated rise rejects a standing entry before the authored seat release", () => {
  const result = motionSession().motion.author.prepare({
    type: "performance", id: "rise", location,
    performers: [humanPerformer(location, "actor", [
      AutoMovieMotionHumanSeatedTransitions.rise({ seatOff: 0.9, standing: 2.15, seconds: 2.5 }),
    ])],
  });
  assert.equal(result.success, false);
  assert.ok(result.errors.some((finding) => finding.kind === "base" && finding.path.length > 0));
});
