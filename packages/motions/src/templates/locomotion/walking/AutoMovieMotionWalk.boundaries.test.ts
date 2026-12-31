import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { openingOf } from "../../../internal/test/openingOf";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const start = { ...STAGE_START, offset: 0.15 };
const clock = { id: "cross", from: start, body: "actor", seconds: 0.6, shared: 0.25, loads: 0.35 };
const at = (id: string) => ({ type: "instant" as const, id: "@Passage/" + id });

test.each([8, 16])("each of %i steps lifts and lands on its stated part without turning unrelated steps", (count) => {
  for (const first of ["left", "right"] as const) {
    const other = first === "left" ? "right" : "left";
    let treads = 0, trunks = 0;
    // Each foot steps twice in a row. It leaves again with the next step, or after the two of the other one.
    const leaves = (index: number): string | null => {
      const next = index + (index % 2 === 0 ? 2 : 4);
      return next > count ? null : "off" + next;
    };
    const steps = Array.from({ length: count }, (_, index): AutoMovieMotionWalk.IStep => ({
      side: index % 4 < 2 ? first : other,
      until: leaves(index),
      z: (index + 1) * 0.1,
      get on() {
        ++treads;
        return index % 2 === 0 ? "Heel" as const : [{ part: "ToePads" }] as const;
      },
      get trunk() {
        ++trunks;
        return index === 2 ? { pelvis: 3, chest: 8 } : null;
      },
    }));
    const group = AutoMovieMotionWalk.walk({
      ...clock, by: "scene", on: "Sole", arms: null, lifts: 0.04, lowers: -0.03,
      trunk: AutoMovieMotionWalk.TRUNK, steps, opening: openingOf(first, "off1", "off3"),
    });
    assert.deepEqual([treads, trunks], [count, count]);
    const way = findStatement(group, "way", "group").statements;
    const goals = way.filter((item) => item.type === "goal");
    const contacts = way.filter((item) => item.type === "relation");
    assert.equal(contacts.length, count + 2);
    // The first landing changes neither opening contact, including the foot that waits through two steps.
    for (const [index, side] of (["left", "right"] as const).entries()) {
      const initial = contacts[index]!;
      assert.deepEqual(initial.b, facing(onPart("actor", side + "Sole")));
      assert.deepEqual(initial.during.from, at("begin"));
      assert.deepEqual(initial.during.to, at(side === first ? "off1" : "off3"));
    }
    for (const [index, { side }] of steps.entries()) {
      const site = onPart("actor", side + (index % 2 === 0 ? "Heel" : "ToePads"));
      const swing = findStatement(group, "way/named0At" + (3 * index + 1), "goal");
      assert(swing.aim.type === "frame" && swing.aim.in.type === "aligned" && swing.aim.in.place.type === "carried");
      assert.deepEqual(swing.aim.frame, site);
      assert.deepEqual(swing.aim.in.place.frame, facing(held(site, at("begin"))));
      assert.deepEqual(swing.approach?.from, at("off" + (index + 1)));
      const plant = contacts[index + 2]!;
      assert.deepEqual(plant.b, facing(site));
      assert.deepEqual(plant.during.from, at("land" + (index + 1)));
      const release = leaves(index);
      assert.deepEqual(plant.during.to, release === null ? null : at(release));
    }
    const chest = goals.flatMap(({ id, aim }) => {
      if (aim.type !== "frame" || aim.frame.type !== "body" || aim.frame.frame !== "chest") return [];
      assert(aim.hold?.turnY?.type === "held");
      return [[id, numberOf(aim.hold.turnY.value)]];
    });
    assert.deepEqual(chest, [
      ["named1At7", 0], ["named0At8", other === "left" ? 8 : -8],
      ["named1At10", 0], ["named0At11", 0],
    ]);
    const landing = findStatement(group, "way/rootAt" + (3 * count - 1), "goal");
    assert(landing.aim.type === "frame");
    assert.deepEqual(landing.aim.hold?.y, {
      type: "held", value: { type: "length", from: onPart("actor"), to: onPart("actor", "leftSole"), share: -0.03 },
    });
  }
});

test.each(["left", "right"] as const)("a %s rolling step lifts the whole sole and leaves the default for the next step", (side) => {
  const group = AutoMovieMotionWalk.walk({
    ...clock, by: "scene", on: "ToePads", arms: null, lifts: 0.04,
    steps: [{ side, z: 0.1, until: "off2", on: AutoMovieMotionWalk.ROLLS }, { side, z: 0.2, until: null }],
    opening: openingOf(side, "off1", null),
  });
  for (const [index, part] of ["Sole", "ToePads"].entries()) {
    const { aim } = findStatement(group, "way/named0At" + (3 * index + 1), "goal");
    assert(aim.type === "frame");
    assert.deepEqual(aim.frame, onPart("actor", side + part));
  }
  const contacts = findStatement(group, "way", "group").statements.filter((item) => item.type === "relation");
  assert.deepEqual(contacts.map(({ b }) => b), [
    "leftToePads", "rightToePads", side + "Heel", side + "ToePads", side + "ToePads",
  ].map((part) => facing(onPart("actor", part))));
});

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
    steps: [{ side: first, z: 0.1, until: "off2" }, { side: first, z: 0.2, until: null }, { side: other, z: 0.2, until: null }],
    opening: openingOf(first, "off1", "off3"),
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

test.each(["left", "right"] as const)("the first %s swing and opposite support follow the ground from the stated stand", (side) => {
  const other = side === "left" ? "right" : "left";
  const ground = shifted(onPart("platform", "top"), { x: 0.4, z: 0.2 }, rotatedBy("y", 30));
  const to = onPart("bridge", "entry");
  for (const [first, second] of [[0.5, 0.5], [0.25, 0.75]] as const) for (const deck of [ground, undefined, ground]) {
    const marks = [{ side, until: "off2", to, lift: 0.05, leans: first }, { side, until: null, to: onPart("bridge", "exit"), lift: 0.05, leans: second }] as const;
    const walk = AutoMovieMotionWalk.onMarks({
      ...clock, stood: STAGE_START, marks, opening: openingOf(side, "off1", null), ...(deck === undefined ? {} : { ground: deck }),
    });
    const original = (foot: string) => {
      const frame = facing(held(onPart("actor", foot + "Sole"), STAGE_START));
      if (deck === undefined) return frame;
      const support = { ...deck, shared: "@Passage/ground" };
      return { type: "carried", frame, from: held(support, STAGE_START), to: support };
    };
    const release = findStatement(walk, "way/rootAt0", "goal");
    assert.deepEqual(release.when, { type: "moment", at: at("off1") });
    assert(release.aim.type === "frame");
    assert.deepEqual(release.aim.in, original(other));
    for (const axis of ["x", "y", "z", "turnX", "turnY"] as const)
      assert.deepEqual(release.aim.hold?.[axis], { type: "open" });
    assert.deepEqual(release.aim.hold?.turnZ, { type: "held", value: 0 });
    for (const [id, expected, share] of [
      ["named0At1", original(side), 0.5], ["rootAt2", original(other), first],
      ["named0At4", to, 0.5], ["rootAt5", original(other), second],
    ] as const) {
      const { aim } = findStatement(walk, "way/" + id, "goal");
      assert(aim.type === "frame" && aim.in.type === "between");
      assert.deepEqual(aim.in.members[0]!.frame, expected);
      const weights = aim.in.members.map(({ weight }) => numberOf(weight));
      assert.deepEqual(weights, [1 - share, share]);
    }
  }
});

test.each(["left", "right"] as const)("the loaded %s transfer only changes the landing target when its share changes", (side) => {
  const ground = onPart("ground", "top");
  const bearing = onPart("walker", side === "left" ? "foot1" : "foot0");
  const to = shifted(ground, { x: side === "left" ? 0.1 : -0.1, z: 0.12 });
  const transfer = (leans: number) => {
    const group = AutoMovieMotionWalk.onMarks({
      ...clock, loads: 0.4, ground, body: { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } },
      opening: openingOf(side, "off1", null), marks: [{ side, until: null, to, lift: 0.04, leans }],
    });
    const release = findStatement(group, "way/named0At0", "goal");
    assert(release.aim.type === "frame");
    assert.deepEqual(release.aim.frame, { type: "mass", bodies: ["walker"] });
    assert.deepEqual(release.aim.in, facing(bearing));
    assert.deepEqual(release.when, { type: "moment", at: at("off1") });
    const arrival = findStatement(group, "way/rootAt2", "goal");
    assert.deepEqual(arrival.when, { type: "moment", at: at("land1") });
    assert(arrival.aim.type === "frame" && arrival.aim.in.type === "between");
    assert.deepEqual(arrival.aim.frame, onPart("walker"));
    const span = (share: number) => ({ type: "length", from: onPart("walker"), to: onPart("walker", "foot0"), share });
    assert.deepEqual(release.aim.tolerance, { distance: span(0.043), angle: 8 });
    assert.deepEqual(arrival.aim.tolerance, { distance: span(0.108), angle: 20 });
    for (const { hold } of [release.aim, arrival.aim]) {
      assert.deepEqual(hold?.x, { type: "held", value: 0 });
      assert.deepEqual(hold?.y, { type: "open" });
      assert.deepEqual(hold?.z, { type: "held", value: 0 });
    }
    for (const axis of ["turnX", "turnY", "turnZ"] as const) {
      assert.deepEqual(release.aim.hold?.[axis], { type: "open" });
      assert.deepEqual(arrival.aim.hold?.[axis], { type: "held", value: 0 });
    }
    assert.deepEqual(arrival.aim.in.members.map(({ frame }) => frame), [
      { type: "carried", frame: facing(held(bearing, at("begin"))), from: held(ground, at("begin")), to: ground },
      { ...to, shared: "@Passage/mark0" },
    ]);
    assert.deepEqual(arrival.aim.in.members.map(({ weight }) => numberOf(weight)), [1 - leans, leans]);
    assert.deepEqual(findStatement(group, "way/balance1", "goal").when, { type: "interval", from: at("land1"), to: null });
    assert.deepEqual(findStatement(group, "way/touch2", "relation").during, { type: "interval", from: at("land1"), to: null });
    const withoutWeights = { ...arrival, aim: { ...arrival.aim, in: { ...arrival.aim.in, members: arrival.aim.in.members.map(({ frame }) => ({ frame })) } } };
    return group.statements.map((one) => one.type === "group" && one.id === "way"
      ? { ...one, statements: one.statements.map((statement) => statement === arrival ? withoutWeights : statement) }
      : one);
  };
  assert.deepEqual(transfer(0.15), transfer(0.85));
});

test.each(["left", "right"] as const)("a turn on the %s foot keeps the carrier axes until that foot leaves again", (side) => {
  const other = side === "left" ? "right" : "left";
  const sign = side === "left" ? 1 : -1;
  const ground = onPart("ground", "top");
  const deck = onPart("carrier", "deck");
  const entry = shifted(deck, { x: sign * 0.1, z: 0.3 }, rotatedBy("y", sign * 30));
  const leaving = shifted(ground, { x: sign * 0.2, z: 0.5 });
  const cut = { ...STAGE_START, offset: 1.8 };
  const walk = AutoMovieMotionWalk.onMarks({
    ...clock, ground, until: cut, opening: openingOf(side, "off1", "off2"),
    marks: [
      { side, until: "off3", to: entry, lift: 0.05, leans: 0.5 },
      { side: other, until: null, to: shifted(ground, { z: 0.3 }), lift: 0.05, leans: 0.5 },
      { side, until: null, to: leaving, lift: 0.06, leans: 0.5 },
    ],
  });
  const [ledge, exit] = [{ ...entry, shared: "@Passage/mark0" }, { ...leaving, shared: "@Passage/mark2" }];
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
