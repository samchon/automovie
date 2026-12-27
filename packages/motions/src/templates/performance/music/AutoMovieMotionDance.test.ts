import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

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

test("a foot bears from its footfall to its next step, a ball step on its toes until the dance closes", (): void => {
  const dance = (closes: number | null) => readSupports(AutoMovieMotionDance.steps({
    id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes,
    steps: [
      { name: "one", at: 0.8, side: "left", foot: { x: 0.25, z: 0.1 }, ball: true },
      { name: "two", at: 1.5, side: "right", foot: { x: 0.25, z: 0.25 } },
    ],
  }), "a");
  const [right, ball] = [["rightHeel", "rightToePads"], ["leftToePads"]];
  const steps = [FEET, right, right, [...ball, ...right], ball, ball, [...ball, "rightSole"]];
  const open = dance(null);
  assert.deepEqual(open.beats, ["begin", "off one", "mid one", "one", "off two", "mid two", "two", "end"]);
  assert.deepEqual(open.beats.map(open.sites), [...steps, [...ball, "rightSole"]]);
  const closed = dance(0.4);
  assert.deepEqual(closed.beats, ["begin", "off one", "mid one", "one", "off two", "mid two", "two", "stood", "end"]);
  assert.deepEqual(closed.beats.map(closed.sites), [...steps, ["leftHeel", ...ball, "rightSole"], ["leftHeel", ...ball, "rightSole"]]);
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

test("who sways stands on both feet but for the parts that are free", (): void => {
  const standing = (free?: readonly string[]) => {
    const stands = findStatement(AutoMovieMotionDance.sway({
      id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, passes: 1, closes: 0.4, aside: 0.05, ...(free === undefined ? {} : { free }),
    }), "way", "stands");
    assert.ok(stands.type === "group");
    return readSupports(stands, "a").sites("contact");
  };
  assert.deepEqual(standing(), FEET);
  assert.deepEqual(standing(["leftToePads"]), FEET.filter((part) => part !== "leftToePads"));
});

test("the last rise keeps the stated trail until the return to standing", () => {
  for (const passes of [0, 2])
    for (const ends of [undefined, "far"] as const) {
      const dance = AutoMovieMotionDance.sway({
        id: "sway", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, passes,
        ...(ends ? { ends } : {}), closes: 0.4, aside: 0.05, trails: 0.2, sinks: 0.02,
      });
      const share = (index: number) => {
        const root = findStatement(dance, "way", "closes", "way", `rootAt${index}`);
        assert.ok(root.type === "goal" && root.aim.type === "frame" && root.aim.in.type === "offset");
        const x = root.aim.in.shift?.x;
        assert.ok(typeof x === "object" && x !== null && x.type === "length");
        return x.share;
      };
      const rise = ends === "far" ? 2 : 0;
      assert.deepEqual(share(rise), {
        type: "sum", terms: [{ value: 0.05, factor: ends === "far" ? [0.2, -1] : 0.2 }],
      });
      assert.equal(share(rise + 1), 0);
    }
});

test("a step transfers weight to the part bearing the next departure", () => {
  for (const ball of [false, true]) {
    const dance = AutoMovieMotionDance.steps({
      id: "dances", from: STAGE_START, body: "a", by: "scene", lift: 0.06, air: 0.3, closes: null,
      steps: [
        { name: "one", at: 0.8, side: "left", foot: { x: 0.25 }, ball },
        { name: "two", at: 1.5, side: "right", foot: { x: 0.25 } },
        { name: "three", at: 2.2, side: "left", foot: {} },
      ],
    });
    const support = (index: number) => {
      const goal = findStatement(dance, "way", `named0At${index}`);
      assert.ok(goal.type === "goal" && goal.aim.type === "frame" && goal.aim.frame.type === "mass");
      const site = goal.aim.in;
      assert.ok(site.type === "offset" && site.from.type === "body");
      return site.from.frame;
    };
    const held = ball ? "leftToePads" : "leftSole";
    assert.deepEqual([0, 2, 3, 5, 6].map(support), ["rightSole", held, held, "rightSole", "rightSole"]);
  }
});
