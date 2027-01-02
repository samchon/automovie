import assert from "node:assert/strict";
import { test } from "vitest";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { openingOf } from "../../../internal/test/openingOf";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const ground = onPart("ground", "top");
const clock = { loads: 0.35, seconds: 0.6, shared: 0.25 };
const at = (id: string) => ({ type: "instant" as const, id: "@Passage/" + id });
const motion = { ...clock, id: "cross", from: { ...STAGE_START, offset: 0.15 } };

test.each(["left", "right"] as const)("transfer off the %s foot preserves the other rest and both swing origins", (side) => {
  const other = side === "left" ? "right" : "left";
  const sign = side === "left" ? 1 : -1;
  const mark = shifted(ground, { x: sign * 0.1, z: 0.2 }, rotatedBy("y", sign * 15));
  const make = (z: number) => {
    const turntable = shifted(onPart("turntable", "top"), { z });
    const group = AutoMovieMotionWalk.onMarks({
      ...motion, body: "actor", ground, rests: { [side]: turntable }, opening: openingOf(side, "off1", "off3"),
      marks: [
        { side, until: "off2", lift: 0.05, leans: 0.5, to: mark, waits: 0.4 },
        { side, until: null, lift: 0.05, leans: 0.5, to: shifted(mark, { z: 0.1 }) },
        { side: other, until: null, lift: 0.05, leans: 0.5, to: shifted(mark, { x: -sign * 0.2 }) },
      ],
    });
    // Contact, swing and hips refer to one named support. The sole keeps the place on it that it had at the begin.
    const rest = { ...turntable, shared: `@Passage/${side}Rest` };
    const stood = { type: "carried", frame: facing(held(onPart("actor", side + "Sole"), at("begin"))), from: held(rest, at("begin")), to: rest };
    const release = findStatement(group, "way/named0At0", "goal");
    assert(release.aim.type === "frame");
    assert.deepEqual(release.aim.frame, onPart("actor"));
    assert.deepEqual(release.aim.in, facing(onPart("actor", other + "Sole")));
    assert.deepEqual(release.approach?.from, at("begin"));
    assert.equal(findStatement(group, "off1", "instant").bounds?.[0]?.prefers, 0.4);
    const initial = [0, 1].map((i) => findStatement(group, "way/touch" + i, "relation"));
    assert.deepEqual(initial[side === "left" ? 0 : 1]!.a, rest);
    const stays = initial[side === "left" ? 1 : 0]!;
    assert.deepEqual(stays.a, ground);
    assert.deepEqual(stays.during.to, at("off3"));
    for (const [i, from] of [stood, { ...mark, shared: "@Passage/mark0" }].entries()) {
      const goal = findStatement(group, "way/named0At" + (3 * i + 1), "goal");
      assert(goal.aim.type === "frame" && goal.aim.in.type === "between");
      assert.deepEqual(goal.aim.in.members[0]!.frame, from);
      assert.deepEqual(goal.approach?.from, at("off" + (i + 1)));
    }
    return stays;
  };
  assert.deepEqual(make(0), make(0.08));
});

test.each([1, 2])("walk and onMarks declare their own releases for %i walkers", (count) => {
  for (let i = 0; i < count; ++i) {
    const group = AutoMovieMotionWalk.walk({
      ...motion, body: "actor" + i, by: "scene", on: "Sole", arms: null, lifts: 0.06,
      steps: [{ side: "left", z: 0.08, until: "off2" }, { side: "left", z: 0.16, until: null }, { side: "right", z: 0.16, until: null }],
      opening: { left: "off1", right: "off3" },
    });
    for (const [index, part] of ["leftSole", "leftSole", "rightSole"].entries()) {
      const goal = findStatement(group, "way/named0At" + (3 * index + 1), "goal");
      assert(goal.aim.type === "frame");
      assert.deepEqual(goal.aim.frame, onPart("actor" + i, part));
      assert.deepEqual(goal.approach?.from, at("off" + (index + 1)));
    }
  }
});
