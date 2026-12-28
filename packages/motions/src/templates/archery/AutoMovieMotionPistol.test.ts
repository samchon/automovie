import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { findStatement } from "../../internal/test/staging/findStatement";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2, depth: 0.002, spread: 0.015 };
const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: 0.5, arrives: 0.6, tolerance: 2, closing: CLOSING } as const;

const carry = (side: AutoMovieBodySide, how: AutoMovieMotionPistol.Carriage, toward?: IAutoMovieFrameReference) =>
  AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how, ...(toward === undefined ? {} : { toward }) });
const fire = (side: AutoMovieBodySide, body: AutoMovieMotionPistol.IFire["body"] = START.body, reach: number = START.reach) => AutoMovieMotionPistol.fire({
  ...START, body, reach, id: "fires", side, travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
});

/** The frame that the rear sight is asked to, which has to lie beside another one. */
function sightOf(group: IAutoMovieStagingGroup) {
  const { aim } = findStatement(group, "way/sights/way/arrives", "goal");
  assert.ok(aim.type === "frame" && aim.in?.type === "offset");
  assert.deepEqual(aim.frame, onPart("gun", "sight"));
  return aim.in;
}

describe("A pistol in both hands", (): void => {
  test.each([8, 16])("one sight line serves the lift and recovery for each of %i shots", (count) => {
    let eyes = 0, lines = 0;
    for (let i = 0; i < count; ++i) {
      const side = i % 2 === 0 ? "right" : "left";
      const name = i % 3 === 1 ? "near" : "far";
      const reach = i % 3 === 1 ? 0.3 : 0.5;
      const body = {
        id: "a",
        names: {
          get leftEye() { ++eyes; return "left" + name; },
          get rightEye() { ++eyes; return "right" + name; },
        },
      };
      const group = fire(side, body, reach);
      const up = sightOf(group);
      const { aim } = findStatement(group, "way/stays/way/arrives", "goal");
      assert.ok(aim.type === "frame");
      assert.equal(up.shift?.z, reach);
      assert.ok(up.from.type === "aligned" && up.from.place.type === "held");
      assert.deepEqual(up.from.place.frame, onPart("a", side + name));
      assert.deepEqual(aim.in, up);
      lines += new Set([up, aim.in]).size;
    }
    assert.deepEqual({ eyes, lines }, { eyes: count, lines: count });
  });

  test.each(["left", "right"] as const)("is aimed over its sights by the eye of the %s hand that shoots, as far ahead as asked", (side): void => {
    const free = sightOf(carry(side, "aim"));
    assert.deepEqual(free.shift, { z: 0.5 });
    // The eye and the way the body looked when the act began, so that a head that turns later moves no pistol.
    assert.ok(free.from.type === "aligned" && free.from.place.type === "held" && free.from.attitude.type === "held");
    assert.deepEqual([free.from.place.frame, free.from.attitude.frame], [onPart("a", `${side}Eye`), onPart("a")]);

    const mark = worldAt({ x: 0.2, y: 1.5, z: 5 });
    const aimed = carry(side, "aim", mark);
    const line = sightOf(aimed);
    assert.ok(line.from.type === "aimed");
    assert.deepEqual([line.from.from, line.from.axis, line.from.toward, line.shift], [free.from, { x: 0, y: 0, z: 1 }, mark, { z: 0.5 }]);
    const eyeLine = findStatement(aimed, "way/eyeLine", "goal");
    assert.ok(eyeLine.aim.type === "frame");
    assert.deepEqual(eyeLine.aim.frame, onPart("a", `${side}Eye`));
    assert.deepEqual(eyeLine.aim.in, free.from.place);
    assert.ok(eyeLine.when.type === "interval");
    assert.deepEqual(eyeLine.when.from, at("@Pistol/way/sights/arrival"));
    assert.equal(eyeLine.when.to, null);
    const way = findStatement(aimed, "way", "group");
    assert.ok(way.statements.some(({ id }) => id === "looks0"), "the head looks at the mark");
    assert.equal(findStatement(carry(side, "aim"), "way", "group").statements.some(({ id }) => id === "looks0"), false);
  });

  test("is carried ready on the side of the hand that shoots, with the muzzle up or down", (): void => {
    for (const [name, turn] of [["highReady", -1], ["lowReady", 1]] as const) for (const [side, out] of [["left", 1], ["right", -1]] as const) {
      const ready = carry(side, AutoMovieMotionPistol.READY_CARRIAGES[name]);
      assert.ok(!findStatement(ready, "way", "group").statements.some(({ id }) => id === "eyeLine"));
      const { shift, by } = sightOf(ready);
      const x = shift?.x;
      assert.ok(typeof x === "object" && x.type === "length" && typeof x.share === "object" && x.share.type === "sum");
      // The left of a person is +X.
      assert.deepEqual(x.share.terms.map(({ factor }) => factor), [out], `${name} by the ${side} hand`);
      const [first, ...others] = by.rotation.turns ?? [];
      assert.ok(first?.axis === "x" && others.length === 0 && typeof first.degrees === "object" && first.degrees.type === "sum");
      // About +X a positive turn takes +Z, along which the barrel runs, down.
      const [{ value, factor }] = first.degrees.terms as readonly [{ value: number; factor: number }];
      assert.equal(Math.sign(value * factor), turn, `${name} pitches the muzzle`);
    }
  });

  test("stays in both hands until the act is called off, the index off the trigger", (): void => {
    const group = carry("right", "aim");
    for (const [id, palm] of [["held", "rightPalm"], ["helped", "leftPalm"]] as const) {
      const { a, b } = findStatement(group, `way/${id}/way/holds`, "relation");
      assert.ok(JSON.stringify(a).includes('"grip"') && JSON.stringify(b).includes(`"${palm}"`), `${palm} round the grip`);
    }
    const closing = (hand: string) => findStatement(group, `way/${hand}/way`, "group").statements.flatMap((one) => one.type === "meeting" && one.a.only !== undefined ? one.a.only : []).map(({ part }) => part);
    assert.ok(closing("hand").includes("rightMiddleDistal"));
    assert.equal(closing("hand").some((part) => part.includes("Index")), false, "the index of the hand that shoots closes on nothing");
    assert.ok(closing("supportHand").includes("leftIndexDistal"));
    for (const id of ["shown", "end"]) assert.equal(findStatement(group, id, "instant").bounds?.at(-1)?.most, 0, `${id} adds no time of its own`);
  });

  test("is fired once the sights are there, taken by the kick and brought back on the same mark", (): void => {
    const group = fire("right");
    assert.deepEqual(findStatement(group, "shown", "instant").bounds?.[0]?.after, at("@Pistol/way/sights/arrival"));
    assert.deepEqual((["break", "launch", "end"] as const).map((id) => findStatement(group, id, "instant").bounds?.[0]?.after), [at("@Pistol/way/fires/break"), at("@Pistol/way/fires/launch"), at("@Pistol/way/fires/end")]);
    const eye = findStatement(group, "way/eyeLine", "goal");
    assert.ok(eye.when.type === "interval");
    assert.deepEqual(eye.when.from, at("@Pistol/way/sights/arrival"));
    assert.equal(eye.when.to, null, "the eye keeps its line during recoil and recovery");
    // Nothing holds the pistol on the mark while it kicks.
    const sights = findStatement(group, "way/sights/way/arrives", "goal");
    assert.ok(sights.when.type === "interval" && sights.when.to?.type === "instant");
    assert.match(sights.when.to.id, /end$/);
    assert.deepEqual(findStatement(group, "way/sights/end", "instant").bounds?.at(-1)?.after, at("@Pistol/fires/launch"));
    const { aim } = findStatement(group, "way/stays/way/arrives", "goal");
    assert.ok(aim.type === "frame");
    assert.deepEqual([aim.frame, aim.in], [onPart("gun", "sight"), sightOf(group)]);
  });
});
