import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { drawnAbout } from "../../internal/test/staging/drawnAbout";
import { findStatement } from "../../internal/test/staging/findStatement";
import { sharedDraws } from "../../internal/test/staging/sharedDraws";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2, depth: 0.002, spread: 0.015 };
const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: 0.5, arrives: 0.6, tolerance: 2, closing: CLOSING } as const;

const carry = (side: AutoMovieBodySide, how: AutoMovieMotionPistol.Carriage, toward?: IAutoMovieFrameReference) =>
  AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how, ...(toward === undefined ? {} : { toward }) });
const fire = (
  side: AutoMovieBodySide,
  body: AutoMovieMotionPistol.IFire["body"] = START.body,
  reach: number = START.reach,
  shots: AutoMovieMotionPistol.IFire["shots"] = [],
) => AutoMovieMotionPistol.fire({
  ...START, body, reach, id: "fires", side, travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots,
});

/** The frame that the rear sight is asked to, which has to lie beside another one. */
function sightOf(group: IAutoMovieStagingGroup) {
  const { aim } = findStatement(group, "way/sights/way/arrives", "goal");
  assert.ok(aim.type === "frame" && aim.in?.type === "offset");
  assert.deepEqual(aim.frame, onPart("gun", "sight"));
  return aim.in;
}

describe("A pistol in both hands", (): void => {
  test("the raised index stays free through carry and yields at the firing act", () => {
    const aimed = carry("left", "aim", onPart("mark", "centre"));
    const firing = fire("right");
    for (const [group, side] of [[aimed, "left"], [firing, "right"]] as const) {
      const index = findStatement(group, "way/index", "group");
      assert.equal(findStatement(index, "arrival", "instant").bounds?.[0]?.prefers, 0.2);
      for (const [i, part] of ["Proximal", "Intermediate", "Distal"].entries()) {
        const { aim, when } = findStatement(index, `way/shows${i}`, "goal");
        assert.ok(aim.type === "measure" && when.type === "interval");
        assert.deepEqual(aim.measure, { type: "coordinate", coordinate: { body: "a", of: `${side}Index${part}`, axis: "flexion" } });
        assert.deepEqual(when.to, group === aimed ? null : at("@Posture/end"));
      }
    }
    assert.deepEqual(findStatement(firing, "way/index/end", "instant").bounds?.at(-1),
      { after: at("@Pistol/fires/begin"), least: 0, most: 0 });
  });

  test("one draw brings the support to the sights and a separate draw brings the head and eyes to the mark", () => {
    const arrives = { type: "drawn", law: "even", mean: 0.6, deviation: 0.05, per: "occurrence", key: "arrival" } as const;
    const looksArrives = { ...arrives };
    const start = {
      ...START, side: "right", arrives, toward: worldAt({ x: 0.2, y: 1.5, z: 5 }),
      closing: { ...CLOSING, looksArrives },
    } as const;
    for (const group of [
      AutoMovieMotionPistol.carry({ ...start, id: "raises", how: "aim" }),
      AutoMovieMotionPistol.fire({
        ...start, id: "fires", travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1,
        trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
      }),
    ]) {
      const last = (path: string) => findStatement(group, "way/" + path, "instant").bounds?.at(-1);
      assert.equal(last("sights/arrival")?.prefers, arrives);
      assert.equal(last("looks/arrival")?.prefers, looksArrives);
      assert.notEqual(last("sights/arrival")?.prefers, last("looks/arrival")?.prefers);
      for (const path of ["helped/contact", "supportHand/open"])
        assert.deepEqual(last(path), { after: at("@Pistol/sights/arrival"), least: 0, most: 0 });
      assert.equal(last("supportHand/closed")?.prefers, CLOSING.supportCloses);
      assert.equal(last("hand/open")?.prefers, CLOSING.handArrives);
    }
  });

  test("both hands read one drawn grip, and the sights one drawn tolerance and reach", (): void => {
    const start = {
      ...START, side: "right", tolerance: drawnAbout(2),
      closing: { ...CLOSING, depth: drawnAbout(0.002), spread: drawnAbout(0.015) },
    } as const;
    const kept: readonly (readonly [number, string])[] = [[0.002, "@Pistol/depth"], [0.015, "@Pistol/spread"], [2, "@Pistol/tolerance"]];
    for (const how of ["aim", AutoMovieMotionPistol.READY_CARRIAGES.lowReady] as const)
      assert.deepEqual(sharedDraws(AutoMovieMotionPistol.carry({ ...start, id: "raises", how })), new Map(kept));
    // The lift, the kick, the recovery and the hold after it all count from one place of the sights.
    assert.deepEqual(sharedDraws(AutoMovieMotionPistol.fire({
      ...start, reach: drawnAbout(0.5), id: "fires", travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1,
      trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    })), new Map([...kept, [0.5, "@Pistol/reach"]]));
  });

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
    assert.deepEqual([line.from.from, line.from.axis, line.from.toward, line.shift], [free.from, { x: 0, y: 0, z: 1 }, { ...mark, shared: "@Pistol/mark" }, { z: 0.5 }]);
    const eyeLine = findStatement(aimed, "way/eyeLine/way/arrives", "goal");
    assert.ok(eyeLine.aim.type === "frame");
    assert.deepEqual(eyeLine.aim.frame, onPart("a", `${side}Eye`));
    assert.deepEqual(eyeLine.aim.in, free.from.place);
    assert.ok(eyeLine.when.type === "interval");
    assert.equal(eyeLine.when.to, null);
    assert.deepEqual(findStatement(aimed, "way/eyeLine/arrival", "instant").bounds?.at(-1)?.after, at("@Pistol/sights/arrival"));
    const way = findStatement(aimed, "way", "group");
    assert.ok(way.statements.some(({ id }) => id === "looks"), "the head looks at the mark");
    assert.equal(findStatement(carry(side, "aim"), "way", "group").statements.some(({ id }) => id === "looks"), false);
  });

  test.each(["aim", "lowReady"] as const)("goes on from another act with its place in %s counted from the stated stand", (how): void => {
    const begin = at("@Pistol/begin");
    const carriage: AutoMovieMotionPistol.Carriage = how === "aim" ? "aim" : AutoMovieMotionPistol.READY_CARRIAGES[how];
    for (const [stood, expected] of [[undefined, begin], [at("waits/end"), at("waits/end")]] as const) {
      const { from } = sightOf(AutoMovieMotionPistol.carry({ ...START, id: "raises", side: "right", how: carriage, ...(stood === undefined ? {} : { stood }) }));
      if (from.type === "aligned") {
        assert.ok(from.place.type === "held" && from.attitude.type === "held");
        assert.deepEqual([from.place.at, from.attitude.at], [expected, expected]);
      } else {
        assert.ok(from.type === "held");
        assert.deepEqual(from.at, expected);
      }
    }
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

  test("the shot takes its target or speed from launch without retiming the grip or recovery", () => {
    const thing = onPart("shot", "middle");
    const grip = { a: onPart("gun", "mouth"), b: thing, lead: 1 } as const;
    const target = onPart("mark", "centre");
    const arrives = at("impact");
    const velocity = { linear: { x: 0, y: 0, z: 20 } };
    const toMark = fire("right", "a", 0.5, [{ grip, thing, leaves: { type: "place", target, arrives } }]);
    const bySpeed = fire("right", "a", 0.5, [{ grip, thing, leaves: { type: "speed", in: { type: "world" }, velocity, speedTolerance: 0.5 } }]);
    const shot = "way/fires/way/shots0";
    for (const act of [toMark, bySpeed]) {
      const held = "way/fires/way/grips0";
      const hold = findStatement(act, held + "/way/holds", "relation");
      assert.deepEqual([hold.a, hold.b], [grip.a, thing]);
      assert.deepEqual(hold.during, { type: "interval", from: at("@Contact/contact"), to: at("@Contact/end") });
      // It holds from the first moment of the shot to its launch.
      assert.deepEqual(findStatement(act, held + "/begin", "instant").bounds, [{ after: at("@Shooting/begin"), least: 0, most: 0 }]);
      assert.deepEqual(findStatement(act, held + "/contact", "instant").bounds, [{ after: at("@Contact/begin"), least: 0, most: 0 }]);
      assert.deepEqual(findStatement(act, held + "/end", "instant").bounds?.at(-1), { after: at("@Shooting/launch"), least: 0, most: 0 });
      assert.deepEqual(findStatement(act, shot + "/begin", "instant").bounds,
        [{ after: at("@Shooting/launch"), least: 0, most: 0 }]);
    }
    for (const path of ["way/held", "way/helped", "way/fires/way/returns0", "way/stays"])
      assert.deepEqual(findStatement(toMark, path, "group"), findStatement(bySpeed, path, "group"));
    const aimed = findStatement(toMark, shot + "/way/arrives", "goal");
    assert.ok(aimed.required && aimed.aim.type === "frame");
    assert.deepEqual([aimed.aim.frame, aimed.aim.in], [thing, target]);
    assert.deepEqual(aimed.when, { type: "moment", at: at("@Strike/end") });
    assert.deepEqual(findStatement(toMark, shot + "/end", "instant").bounds?.at(-1), { after: arrives, least: 0, most: 0 });
    const sent = findStatement(bySpeed, shot + "/way/leavesWith", "goal");
    assert.ok(sent.aim.type === "frame");
    assert.deepEqual(sent.when, { type: "moment", at: at("@Strike/begin") });
    assert.deepEqual([sent.aim.frame, sent.aim.in, sent.aim.velocity, sent.aim.speedTolerance], [thing, { type: "world" }, velocity, 0.5]);
    assert.deepEqual(findStatement(bySpeed, shot + "/end", "instant").bounds,
      [{ after: at("@Strike/begin"), least: 0, most: 0 }]);
  });

  test("is fired once the sights are there, taken by the kick and brought back on the same mark", (): void => {
    const group = fire("right");
    assert.deepEqual(findStatement(group, "shown", "instant").bounds?.[0]?.after, at("@Pistol/way/sights/arrival"));
    assert.deepEqual((["break", "launch", "end"] as const).map((id) => findStatement(group, id, "instant").bounds?.[0]?.after), [at("@Pistol/way/fires/break"), at("@Pistol/way/fires/launch"), at("@Pistol/way/fires/end")]);
    const eye = findStatement(group, "way/eyeLine/way/arrives", "goal");
    assert.ok(eye.when.type === "interval");
    assert.equal(eye.when.to, null, "the eye keeps its line during recoil and recovery");
    assert.deepEqual(findStatement(group, "way/eyeLine/arrival", "instant").bounds?.at(-1)?.after, at("@Pistol/sights/arrival"));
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
