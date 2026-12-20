import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanStrike as Strike } from "./AutoMovieMotionHumanStrike";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.test.ts",
  line: 23, column: 16,
};

function mark(x: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: {
    position: { x, y: 0, z: 0.3 }, rotation: movementRig.ORIGIN.rotation,
  } };
}

test.each(["left", "right"] as const)("the %s foot lands before the other leaves in blade footwork", (first) => {
  const left = mark(0.125), right = mark(-0.125);
  const play = Strike.stageBladeFootwork({
    first, firstGoal: first === "left" ? left : right, followGoal: first === "left" ? right : left,
    lift: 0.1, firstSeconds: 0.4, between: 0.2, followSeconds: 0.4, hold: 0.6,
    propCue: "firstSettle",
    trunk: { type: "trunkLean", props: {
      start: "firstLift", end: "followSettle",
      rise: { start: "firstLift", end: "firstSettle" },
      fall: { start: "followLift", end: "followSettle" },
      toward: { type: "heading", azimuth: 0 }, angle: 15, share: "spine",
    } },
  });
  const result = motionSession().motion.prepare({
    type: "performance", id: "steps", location, performers: [humanPerformer(location, "a", [play])],
  }, { frames: [
    { type: "site", performer: "a", path: ["soleLeft"] },
    { type: "site", performer: "a", path: ["soleRight"] },
  ] });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const action = reader.actions[0]!;
  function cue(name: string): number {
    const found = action.events.find((event) => event.name === name);
    assert.ok(found, name);
    return found.filmSecond;
  }
  assert.equal(cue("firstLift"), 0);
  assert.ok(nclose(cue("firstSettle"), 0.4));
  assert.ok(nclose(cue("followLift"), 0.6));
  assert.ok(nclose(cue("followSettle"), 1));
  assert.equal(cue("propCue"), cue("firstSettle"));
  assert.equal(action.decisive, cue("propCue"));
  assert.deepEqual(reader.footfalls.map((fall) => fall.foot),
    first === "left" ? ["leftFoot", "rightFoot"] : ["rightFoot", "leftFoot"]);
  function soles(time: number) {
    return readPerformance(reader, time).performers[0]!.frames.map((frame) => frame.world.translation);
  }
  const start = soles(0);
  const end = soles(reader.interval.end);
  const pause = soles(cue("followLift"));
  for (const [i, goal] of [left, right].entries()) {
    assert.ok(vclose(end[i]!, goal.transform.position, Tolerance.FILM_SITE));
    const landed = i === (first === "left" ? 0 : 1);
    assert.ok(vclose(pause[i]!, landed ? end[i]! : start[i]!, Tolerance.FILM_SITE));
  }
});
