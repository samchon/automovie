import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const start = { ...STAGE_START, offset: 0.15 };
const clock = { id: "cross", from: start, body: "actor", seconds: 0.6, shared: 0.25, loads: 0.35 };
const at = (id: string) => ({ type: "instant", id: "@Passage/" + id });

function stationaryHeels(act: IAutoMovieStagingGroup) {
  return findStatement(act, "way", "group").statements.flatMap((item) => {
    if (item.type !== "relation") return [];
    assert(item.b.type === "offset" && item.b.from.type === "body");
    const site = item.b.from.frame;
    return site?.endsWith("Heel") ? [{ site, ...item.during }] : [];
  });
}

test.each(["left", "right"] as const)("stationary heels settle together after closing but separately after even steps led by %s", (first) => {
  const other = first === "left" ? "right" : "left";
  const gait = {
    ...clock, by: "scene", on: [{ part: "ToePads" }, { part: "Heel", bears: "still" }], lifts: 0.04,
  } as const;
  const closing = AutoMovieMotionWalk.walk({
    ...gait, arms: null, settles: 0.2,
    steps: [{ side: first, z: 0.1 }, { side: first, z: 0.2 }, { side: other, z: 0.2 }],
  });
  const heels = stationaryHeels(closing);
  assert.equal(heels.length, 4);
  for (const site of ["leftHeel", "rightHeel"]) {
    const [initial, final] = heels.filter((heel) => heel.site === site);
    assert.deepEqual(initial?.from, at("begin"));
    assert.deepEqual(initial?.to, at("off1"));
    assert.deepEqual(final?.from, at("settled"));
    assert.equal(final?.to, null);
  }

  for (const passes of [1, 2]) {
    const steady = AutoMovieMotionWalk.evenly({ ...gait, first, passes, lowers: -0.05, step: 0.1 });
    const cycle = findStatement(steady, "way/pass", "cycle");
    for (const { statements } of cycle.members) {
      const contacts = statements.filter((s) => s.type === "relation");
      assert.equal(contacts.length, 1);
      const foot = contacts[0]!.b;
      assert(foot.type === "offset" && foot.from.type === "body" && foot.from.frame?.endsWith("ToePads"));
    }
    const final = stationaryHeels(steady).filter(({ to }) => to === null);
    assert.deepEqual(final.map(({ site, from }) => {
      assert(from.type === "instant" && from.id === "cross/end");
      return [site, numberOf(from.offset ?? 0)];
    }), [[first + "Heel", -0.6], [other + "Heel", 0]]);
  }
});

test.each(["left", "right"] as const)("a turn on the %s foot keeps the carrier axes until that foot leaves again", (side) => {
  const other = side === "left" ? "right" : "left";
  const sign = side === "left" ? 1 : -1;
  const ground = onPart("ground", "top");
  const deck = onPart("carrier", "deck");
  const ledge = shifted(deck, { x: sign * 0.1, z: 0.3 }, rotatedBy("y", sign * 30));
  const exit = shifted(ground, { x: sign * 0.2, z: 0.5 });
  const cut = { ...STAGE_START, offset: 1.8 };
  const walk = AutoMovieMotionWalk.onMarks({
    ...clock, ground, until: cut,
    marks: [
      { side, to: ledge, lift: 0.05 },
      { side: other, to: shifted(ground, { z: 0.3 }), lift: 0.05 },
      { side, to: exit, lift: 0.06 },
    ],
  });
  const plant = findStatement(walk, "way/touch2", "relation");
  assert.deepEqual(plant.a, ledge);
  assert.deepEqual(plant.b, facing(onPart("actor", side + "Sole")));
  assert.deepEqual(plant.during, { type: "interval", from: at("land1"), to: at("off3") });
  const landing = findStatement(walk, "way/rootAt5", "goal");
  assert(landing.aim.type === "frame" && landing.aim.in.type === "between");
  assert.deepEqual(landing.aim.in.members[0]!.frame, ledge);
  const swing = findStatement(walk, "way/named0At7", "goal");
  assert(swing.aim.type === "frame" && swing.aim.in.type === "between");
  assert.deepEqual(swing.aim.in.members.map(({ frame }) => frame), [ledge, exit]);
  assert.deepEqual(swing.approach?.from, at("off3"));
  assert.deepEqual(findStatement(walk, "way", "group").until, cut);
});
