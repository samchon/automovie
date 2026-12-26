import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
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
    const sit = supports(AutoMovieMotionSeat.sit(input));
    const cut = supports(AutoMovieMotionSeat.sit({ ...input, until: at("start", 0.6) }));
    assert.deepEqual(cut.way.until, at("../../start", 0.6));
    assert.deepEqual(cut.way.statements, sit.way.statements);
    assert.deepEqual(cut.beats, sit.beats);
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
});

/** Read declared half-open spans at each named beat, before applying a possible cancellation. */
function supports(group: IAutoMovieStagingGroup) {
  const moments = group.statements.filter((one) => one.type === "instant");
  const beats = moments.map(({ id }) => id);
  const way = group.statements.find((one) => one.type === "group");
  assert.ok(way && way.id === "way");
  const index = (ref: IAutoMovieInstantReference): number => {
    assert.ok(ref.type === "instant");
    const i = beats.findIndex((beat) => ref.id === `../${beat}`);
    assert.ok(i >= 0, ref.id);
    return i;
  };
  const spans = way.statements.flatMap((one) => {
    if (one.type !== "relation") return [];
    const { b, during } = one;
    assert.ok(b.type === "offset" && b.from.type === "body" && b.from.body === START.body && b.from.frame);
    const from = index(during.from);
    const to = during.to === null ? beats.length : index(during.to);
    assert.ok(from < to, one.id);
    return [{ part: b.from.frame, from, to }];
  });
  const sites = (beat: string): string[] => {
    const i = beats.indexOf(beat);
    assert.ok(i >= 0, beat);
    return spans.filter(({ from, to }) => from <= i && i < to).map(({ part }) => part).sort(byName);
  };
  for (const beat of beats)
    assert.ok(new Set(sites(beat)).size >= 2, `${group.id}/${beat}`);
  const delay = (beat: string) => moments[beats.indexOf(beat)]?.bounds?.[0]?.prefers;
  return { beats, way, sites, delay };
}
