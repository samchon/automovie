import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

const START = { body: "actor", from: at("start") };
const GROUND = onPart("ground", "top");
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const byName = (a: string, b: string): number => a === b ? 0 : a < b ? -1 : 1;

describe("Declared supports during changes of stance", (): void => {
  for (const side of ["left", "right"] as const) {
    test(`transfers from the ${side} knee to the other foot without a gap`, (): void => {
      const other = side === "left" ? "right" : "left";
      for (const on of ["one", "both", "heels"] as const)
        for (const rises of [false, true])
          for (const hold of [0, 0.3]) {
            const { sites, beats } = supports(AutoMovieMotionKneel.kneel({
              ...START, ground: GROUND, id: "kneel", side, on, rises,
              seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold },
            }));
            assert.equal(beats.includes("kept"), hold > 0);
            assert.equal(beats.includes("rest"), rises);
            const knees = (beat: string) => sites(beat).filter((part) => part.endsWith("Knee"));
            assert.deepEqual(knees("down"), [`${side}Knee`]);
            if (on === "one") {
              // With no hold the first knee lifts at the start of the return.
              assert.deepEqual(knees("settled"), rises && hold === 0 ? [] : [`${side}Knee`]);
              if (rises && hold > 0) assert.deepEqual(knees("kept"), []);
            } else assert.deepEqual(knees("settled"), ["leftKnee", "rightKnee"]);
            if (rises && on !== "one") {
              assert.deepEqual(knees("passesUp"), [`${side}Knee`]);
              assert.deepEqual(sites("plants"), [`${side}ToePads`, `${other}Heel`, `${other}ToePads`].sort(byName));
            }
            assert.deepEqual(sites("end"), rises ? FEET : sites("settled"));
          }
    });

    test(`matches floor contacts across each descent and return with the ${side} foot first`, (): void => {
      for (const [onto, last] of [
        ["seat", "seated"], ["back", "supine"], ["front", "prone"], ["hands", "plank"], ["fours", "fours"],
      ] as const) {
        const standing = { ...START, ground: GROUND, side };
        for (const custom of [false, true]) {
          const down = supports(AutoMovieMotionFloor.down({
            ...standing, id: "down", onto, until: at("up/begin"),
            ...(custom ? { seconds: { [last]: 1.1 } } : {}),
          }));
          const up = supports(AutoMovieMotionFloor.up({
            ...standing, id: "up", off: onto, from: at("down/end"), stood: START.from,
            ...(custom ? { seconds: { stands: 0.9 } } : {}),
          }));
          assert.deepEqual(down.beats.slice(-2), [last, "end"]);
          assert.deepEqual(up.beats.slice(-2), ["stands", "end"]);
          assert.deepEqual(down.sites("begin"), FEET);
          assert.deepEqual(down.sites(last), up.sites("begin"), onto);
          assert.deepEqual(up.sites("end"), FEET);
          if (custom) {
            assert.equal(down.delay(last), 1.1);
            assert.equal(up.delay("stands"), 0.9);
          }
        }
      }
    });
  }

  test("keeps the seat through gathering and the feet through standing, with the cut scoped to the way", (): void => {
    const on = onPart("stool", "top");
    const input = { ...START, id: "sit", on, seconds: 1.4 };
    const full = AutoMovieMotionSeat.sit(input);
    const stopped = AutoMovieMotionSeat.sit({ ...input, until: at("start", 0.6) });
    const sit = supports(full);
    const cut = supports(stopped);
    assert.deepEqual(cut.way.until, at("../../start", 0.6));
    assert.deepEqual(cut.way.statements, sit.way.statements);
    assert.deepEqual(cut.beats, sit.beats);
    assert.ok(!full.statements.some(({ id }) => id === "footing"));
    const footing = stopped.statements.find(({ id }) => id === "footing");
    assert.ok(footing?.type === "group");
    const begin = footing.statements.find(({ id }) => id === "begin");
    assert.ok(begin?.type === "instant");
    assert.deepEqual(begin.bounds, [{ after: at("../../start", 0.6), least: 0, most: 0 }]);
    const held = readSupports(footing, "actor");
    assert.deepEqual(held.way.until, at("../../sits"));
    assert.deepEqual(held.sites("contact"), FEET);
    assert.deepEqual(sit.sites("lowers"), FEET);
    assert.deepEqual(sit.sites("sits"), [...FEET, "seat"]);
    const rise = supports(AutoMovieMotionSeat.rise({
      ...START, id: "rise", on, from: at("sit/end"), seconds: 1,
    }));
    assert.deepEqual(rise.sites("begin"), sit.sites("sits"));
    assert.deepEqual(rise.sites("gathers"), FEET);
    assert.deepEqual(rise.sites("rises"), FEET);
    assert.deepEqual(rise.sites("stands"), FEET);
    assert.deepEqual(["gathers", "rises", "stands"].map(rise.delay), [0.35, 0.3, 0.35].map((factor) => sum({ value: 1, factor })));
    const bends = rise.way.statements.flatMap((goal) => {
      if (goal.type !== "goal" || goal.aim.type !== "measure" || goal.aim.measure.type !== "coordinate")
        return [];
      assert.deepEqual(goal.when, { type: "moment", at: at("../stands") });
      assert.deepEqual(goal.aim.within, { least: 0, most: 0 });
      return [goal.aim.measure.coordinate];
    });
    assert.deepEqual(bends, ["leftLowerLeg", "rightLowerLeg"].map((of) => ({ body: "actor", of, axis: "flexion" })));
  });

  test("the chest of a sitter is ahead of the seat by the stated share of a leg", (): void => {
    const { way } = supports(AutoMovieMotionSeat.sit({ ...START, id: "sit", on: onPart("stool", "top"), leans: 0.08 }));
    const ahead = way.statements.flatMap((goal) =>
      goal.type === "goal" && goal.when.type === "moment" && goal.when.at.type === "instant" && goal.when.at.id === "../sits" &&
      goal.aim.type === "frame" && goal.aim.frame.type === "body" && goal.aim.frame.frame === "chest" ? [goal.aim.hold?.z] : []);
    assert.deepEqual(ahead, [{ type: "held", value: limbsOf("actor").leg(0.08) }]);
  });
});

/** The declared supports of a body that is never without two of them. */
function supports(group: IAutoMovieStagingGroup): readSupports.ISupports {
  const read: readSupports.ISupports = readSupports(group, START.body);
  for (const beat of read.beats)
    assert.ok(new Set(read.sites(beat)).size >= 2, `${group.id}/${beat}`);
  return read;
}
