import assert from "node:assert/strict";
import { test } from "vitest";

import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { facing } from "../../internal/statement/facing";
import { held } from "../../internal/statement/held";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertEventOrder } from "../../internal/test/staging/assertEventOrder";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertPositionWish } from "../../internal/test/staging/assertPositionWish";
import { assertRelationChange } from "../../internal/test/staging/assertRelationChange";
import { compileActs } from "../../internal/test/staging/compileActs";
import { deliveryStand } from "../../internal/test/staging/deliveryStand";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { listMissed } from "../../internal/test/staging/listMissed";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../internal/test/staging/velocityAt";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionStriking } from "../../templates/activity/striking/AutoMovieMotionStriking";
import { AutoMovieMotionTravel } from "../passage/AutoMovieMotionTravel";

useStageCompiler();

const HALF = { x: 0.05, y: 0.05, z: 0.05 };
const PAD = placeBox({ id: "pad", half: HALF, mass: null, at: { x: 5, y: 1, z: 5 } });
const TIP = onPart("arm", "tip");
const TARGET = { x: 0, y: 0.7, z: 0.7 };
const TURN = { x: 0, y: 0.05, z: -0.25 };
const BACK = { x: 0.1, y: 0.95, z: 0.5 };
const ACROSS = { x: 0.1, y: 0, z: 0 };
const BLOW = {
  id: "strike", from: STAGE_START, speed: null, law: { type: "pass" },
  preparation: 0.5, finish: 0.25, grips: [], holds: null, raises: [],
} as const;

/** A falling weight makes the end of the course contact visible independently of the arm. */
function delivery(beat: number, moving: boolean) {
  const stand = deliveryStand("strike/hits", "strike/contact");
  const weight = placeBox({ id: "weight", half: HALF, mass: 1, at: { x: 2, y: 1, z: 0 } });
  const pad = moving
    ? placeBox({ id: "pad", half: HALF, mass: 1, at: { ...TARGET, x: -0.1 }, velocity: ACROSS })
    : PAD;
  const across = moving ? AutoMovieMotionTravel.go({
    id: "across", body: "pad", frame: onPart("pad"), from: STAGE_START, lasts: null, faces: "keyed",
    marks: [{ at: 0, velocity: ACROSS }, { at: 2.25, x: 0.225, velocity: ACROSS }],
  }) : null;
  const target = moving ? onPart("pad", "middle") : worldAt(TARGET);
  const back = moving ? shifted(target, { x: 0.1, y: 0.25, z: -0.2 }) : worldAt(BACK);
  const blow = AutoMovieMotionStriking.blow({
    ...BLOW, ...stand.stance, end: TIP, target,
    windup: { type: "place", turn: TURN }, delivery: at("strike/goes/plant"),
    between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } },
    goes: {
      beats: [{ ...UNSTATED, name: "plant", arrives: beat, sets: "begin", turns: null }],
      contacts: [{
        from: "begin", to: "plant", sets: null,
        a: worldAt({ x: 2, y: 0.95, z: 0 }), b: onPart("weight", "bottom"),
      }],
      balanced: [],
    },
    returns: [{ end: TIP, target: back, arrives: 0.5, stance: UNSTATED }],
  });
  return {
    stand, blow, across,
    stage: { seconds: 2.25, bodies: [...stand.bodies, weight, pad], statements: across ? [across, blow] : [blow] },
  };
}

test.each([false, true])("the course names the contact of the inner strike and the return starts at its finish, moving pad %s", (moving) => {
  const { blow, across } = delivery(1.25, moving);
  const mark = moving ? onPart("pad", "middle") : worldAt(TARGET);
  if (moving) {
    assert.ok(across);
    const path = findStatement(across, "way/goes", "path");
    assert.equal(path.course.type, "points");
    assert.deepEqual(path.course.frame, onPart("pad"));
    assert.deepEqual(path.course.in, held(onPart("pad"), at("@Travel/begin")));
    assert.deepEqual(path.course.points, [
      { at: at("@Travel/begin", 0), place: ORIGIN, shift: {}, velocity: ACROSS },
      { at: at("@Travel/begin", 2.25), place: ORIGIN, shift: { x: 0.225 }, velocity: ACROSS },
    ]);
  } else assert.equal(across, null);
  const bounds = (path: string) => findStatement(blow, path, "instant").bounds;
  for (const act of ["goes", "hits"])
    assert.deepEqual(bounds(act + "/begin"), [{ after: at("@Striking/begin"), least: 0, most: 0 }]);
  assert.deepEqual(bounds("goes/plant"), [{ after: at("@Passage/begin"), least: 0, prefers: 1.25 }]);
  assert.deepEqual(bounds("hits/turn"), [{ after: at("@Strike/begin"), least: 0.5, most: 0.5 }]);
  assert.deepEqual(bounds("hits/contact"), [
    { after: at("@Strike/turn"), least: 0 },
    { after: at("strike/goes/plant"), least: 0, most: 0 },
  ]);
  assert.deepEqual(bounds("hits/end"), [{ after: at("@Strike/contact"), least: 0.25, most: 0.25 }]);
  for (const [name, source] of [["turn", "turn"], ["contact", "contact"], ["finish", "end"]] as const)
    assert.deepEqual(bounds(name), [{ after: at(`@Striking/hits/${source}`), least: 0, most: 0 }]);
  assert.deepEqual(bounds("way/returns0/begin"), [{ after: at("@Striking/finish"), least: 0, most: 0 }]);
  assert.deepEqual(bounds("way/returns0/arrival"), [{ after: at("@Reach/begin"), least: 0, prefers: 0.5 }]);
  assert.deepEqual(findStatement(blow, "way/returns0/way/arrives", "goal").aim, {
    type: "frame", frame: TIP, in: moving ? shifted(mark, { x: 0.1, y: 0.25, z: -0.2 }) : worldAt(BACK), hold: OPEN_TURNS,
  });
  assert.deepEqual(bounds("end"), [
    { after: at("@Striking/finish"), least: 0 },
    { after: at("@Striking/way/returns0/arrival"), least: 0 },
  ]);
  const contact = findStatement(blow, "goes/way/touch0", "relation");
  assert.deepEqual(contact.during, { type: "interval", from: at("@Passage/begin"), to: at("@Passage/plant") });
  assert.deepEqual(contact.a, worldAt({ x: 2, y: 0.95, z: 0 }));
  assert.deepEqual(contact.b, facing(onPart("weight", "bottom")));
  const bearing = findStatement(blow, "hits/bearing0", "relation");
  assert.deepEqual(bearing.during, { type: "interval", from: STAGE_START, to: at("strike/hits/end") });
  assert.deepEqual(bearing.a, onPart("floor", "top"));
  assert.deepEqual(bearing.b, facing(onPart("arm", "sole")));
  const balance = findStatement(blow, "hits/balance", "goal");
  assert.deepEqual(balance.when, { type: "interval", from: at("@Strike/begin"), to: at("@Strike/end") });
  assert.deepEqual(balance.aim, { type: "measure", measure: { type: "support", bodies: ["arm"] }, within: { least: 0 } });
  const zero = { type: "held", value: 0 };
  const open = { type: "open" };
  for (const [id, frame, position] of [
    ["root", onPart("arm"), { x: zero, y: zero, z: zero }],
    ["named0", onPart("member", "tip"), { x: open, y: { type: "held", value: 0.8 }, z: open }],
  ] as const) {
    const goal = findStatement(blow, "hits/way/" + id, "goal");
    assert.deepEqual(goal.when, { type: "moment", at: at("@Strike/contact") });
    assert.deepEqual(goal.approach, { from: at("@Strike/begin") });
    assert.deepEqual(goal.aim, {
      type: "frame", frame, in: worldAt(ORIGIN), tolerance: { distance: 0.001, angle: 0.5 },
      hold: { ...position, ...OPEN_TURNS },
    });
  }
  assert.deepEqual(findStatement(blow, "hits/way/aside", "goal"), {
    type: "goal", id: "aside", when: { type: "moment", at: at("strike/contact") },
    aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "member", of: "turn" } }, within: { least: 20, most: 20 }, tolerance: 0.5 },
  });
  const meeting = findStatement(blow, "hits/touch", "meeting");
  assert.deepEqual(meeting.during, { type: "interval", from: at("@Strike/begin"), to: null });
  assert.deepEqual(meeting.a, { bodies: ["arm"], only: [{ body: "arm", part: "far" }] });
  assert.deepEqual(meeting.b, { bodies: ["pad"] });
  assert.deepEqual(meeting.law, { type: "pass" });
  for (const [id, moment, target] of [
    ["back", "turn", shifted(held(mark, at("@Strike/contact")), TURN)],
    ["arrives", "contact", mark],
  ] as const) {
    const goal = findStatement(blow, `hits/way/${id}`, "goal");
    assert.deepEqual(goal.when, { type: "moment", at: at(`@Strike/${moment}`) });
    assert.deepEqual(goal.aim, { type: "frame", frame: TIP, in: target, hold: OPEN_TURNS });
  }
});

test.each([
  { moving: false, beat: 1, finish: 1.25, end: 1.75, hitX: 0, backX: 0.1 },
  { moving: false, beat: 1.25, finish: 1.5, end: 2, hitX: 0, backX: 0.1 },
  { moving: true, beat: 1, finish: 1.25, end: 1.75, hitX: 0, backX: 0.175 },
  { moving: true, beat: 1.25, finish: 1.5, end: 2, hitX: 0.025, backX: 0.2 },
])(
  "the course lets go at $beat s, the base bears through $finish s and the arm returns at $end s, moving pad $moving",
  ({ moving, beat, finish, end, hitX, backX }) => {
    const { stand, stage } = delivery(beat, moving);
    const played = playActs(stage);
    stand.check(played);
    assert.deepEqual(listMissed(played), []);
    assertEventOrder(played, ["strike/begin", "strike/turn", "strike/contact", "strike/finish", "strike/end"]);
    assertEventOrder(played, ["strike/hits/begin", "strike/hits/turn", "strike/hits/contact", "strike/hits/end"]);
    assertEventOrder(played, ["strike/goes/begin", "strike/goes/plant"]);
    assertEventOrder(played, ["strike/way/returns0/begin", "strike/way/returns0/arrival"]);
    if (moving) {
      assert.equal(played.second("across/end"), 2.25);
      const path = played.report.statements.find(({ statement }) => statement.path.join("/") === "across/way/goes");
      assert.ok(path);
      assert.deepEqual(new Set(path.answers.map(({ part }) => part)), new Set(["place", "heading"]));
      assert.ok(path.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(path));
    }
    for (const [second, names] of [
      [0, ["begin", "hits/begin", "goes/begin"]],
      [0.5, ["turn", "hits/turn"]],
      [beat, ["goes/plant", "goes/end", "hits/contact", "contact"]],
      [finish, ["hits/end", "finish", "way/returns0/begin"]],
      [end, ["way/returns0/arrival", "end"]],
    ] as const)
      for (const name of names) assertNear(played.second("strike/" + name), second, name, 1e-6);
    const bearing = "strike/hits/bearing0";
    const both = [bearing, "strike/goes/way/touch0"];
    for (const path of both) {
      const relations = played.motion.relations.filter(({ statement }) => statement.path.join("/") === path);
      assert.equal(relations.length, 1, path);
      const { interval } = relations[0]!;
      assert.equal(interval.start, 0, path);
      assertNear(interval.end, path === bearing ? finish : beat, path, 1e-6);
    }
    assertRelationChange(played, played.second("strike/turn"), both, both);
    assertRelationChange(played, played.second("strike/contact"), both, [bearing]);
    assertRelationChange(played, played.second("strike/finish"), [bearing], []);
    assertRelationChange(played, played.second("strike/end"), [], []);
    assertPositionWish(played, "strike/hits/way/back", 0.5);
    assertPositionWish(played, "strike/hits/way/arrives", beat);
    assertPositionWish(played, "strike/way/returns0/way/arrives", end);
    for (const side of ["left", "right"] as const) {
      // The windup takes the pad at contact. The return takes it again at the later arrival.
      if (moving) {
        for (const [second, x] of [[0.5, -0.05], [beat, hitX], [end, backX - 0.1]] as const) {
          const point = played.frame("pad", "middle", second, side).position;
          assertNear(distanceOf(point, { ...TARGET, x }), 0, `pad at ${second} from ${side}`, 0.001);
          assertNear(distanceOf(velocityAt(played, "pad", "middle", second, side), ACROSS), 0, "pad velocity", 0.001);
        }
      }
      for (const [second, point] of [
        [0.5, { x: hitX, y: 0.75, z: 0.45 }], [beat, { ...TARGET, x: hitX }], [end, { ...BACK, x: backX }],
      ] as const)
        assertNear(distanceOf(played.frame("arm", "tip", second, side).position, point), 0, `tip at ${second} from ${side}`, 0.001);
      assertNear(played.frame("weight", "bottom", beat, side).position.y, 0.95, "supported until contact");
      const weight = played.frame("weight", "middle", beat, side).position;
      assertNear(distanceOf(weight, { x: 2, y: 1, z: 0 }), 0, "weight at release from " + side, 0.001);
      assertNear(distanceOf(velocityAt(played, "weight", "middle", beat, side), ORIGIN), 0, "release from rest", 0.001);
    }
    const fall = 0.125;
    const dropped = played.frame("weight", "middle", beat + fall).position;
    assertNear(distanceOf(dropped, { x: 2, y: 1 - 9.81 * fall ** 2 / 2, z: 0 }), 0, "released weight", 0.001);
    const speed = velocityAt(played, "weight", "middle", beat + fall, "right");
    assertNear(distanceOf(speed, { ...ORIGIN, y: -9.81 * fall }), 0, "falling during the bearing", 0.001);
  },
);

test.each([
  ["sole", "arm", ".b.from.frame"],
  ["tip", "arm", ".aim.frame.frame"],
  ["bottom", "weight", ".b.from.frame"],
  ["middle", "pad", ".aim.in.frame"],
])("a blow cannot substitute another frame for a missing %s on %s", (site, body, field) => {
  const { stage } = delivery(1, site === "middle");
  const bodies = stage.bodies.map((one) => {
    if (one.id !== body) return one;
    const { rig } = one;
    assert.ok(rig.type === "rig" && rig.sites !== undefined);
    assert.ok(rig.sites.some(({ id }) => id === site));
    return { ...one, rig: { ...rig, sites: rig.sites.filter(({ id }) => id !== site) } };
  });
  const result = compileActs({ ...stage, bodies });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.ok(
    result.errors.some(({ kind, path, value, reason }) =>
      kind === "reference" && path.endsWith(field) && value === site && reason.includes(`"${body}"`)),
    JSON.stringify(result.errors),
  );
});

test.each([0, 0.25])("a free striker carries only its initial speed of %s m/s through the blow", (speed) => {
  const tool = placeBox({ id: "tool", half: HALF, mass: 1, at: ORIGIN, velocity: { ...ORIGIN, z: speed } });
  const { played, errors, warnings } = drawActs({
    bodies: [tool, PAD], seconds: 1.5, gravity: 0,
    statements: [AutoMovieMotionStriking.blow({
      ...BLOW, bearings: [], balanced: [], root: null, named: [], free: [],
      end: onPart("tool", "middle"), target: worldAt({ ...ORIGIN, z: 0.25 }),
      windup: { type: "place", turn: { ...ORIGIN, z: -0.125 } }, delivery: 0.5,
      between: { a: { bodies: ["tool"] }, b: { bodies: ["pad"] } }, goes: null, returns: [],
    })],
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(played.motion.relations, []);
  const goals = ["strike/hits/way/back", "strike/hits/way/arrives"];
  assert.deepEqual([...listMissed(played)].sort(), speed === 0 ? [...goals].sort() : []);
  assert.equal(warnings.length, speed === 0 ? 2 : 0);
  for (const [id, moment, second, target] of [["back", "turn", 0.5, 0.125], ["arrives", "contact", 1, 0.25]] as const) {
    const path = "strike/hits/way/" + id;
    assert.equal(played.second("strike/" + moment), second);
    const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
    assert.ok(row?.wish, path);
    assert.deepEqual(row.answers.map(({ part }) => part), ["x", "y", "z"], path);
    for (const { part, interval, outcome } of row.answers) {
      assert.deepEqual(interval, { start: second, end: second });
      if (part !== "z") assert.equal(outcome.type, "met", path + " " + part);
    }
    const { outcome } = row.answers.find(({ part }) => part === "z")!;
    const misses = warnings.filter(({ reason }) => reason.includes(path));
    const actual = played.frame("tool", "middle", second).position;
    assertNear(distanceOf(actual, { ...ORIGIN, z: speed * second }), 0, path);
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(velocityAt(played, "tool", "middle", second, side), { ...ORIGIN, z: speed }), 0, path + " velocity " + side);
    if (speed === 0) {
      // With no gravity, joint, support or impulse, constant momentum fixes both positions at the origin.
      assert.ok(outcome.type === "nearest" || outcome.type === "impossible", path);
      assert.equal(outcome.remains.unit, "m");
      assertNear(outcome.remains.value, target - actual.z, path);
      assert.deepEqual(misses.map(({ kind, severity, value }) => [kind, severity, value]), [["missed", "warning", outcome.remains.value]]);
    } else {
      assert.equal(outcome.type, "met", path);
      assert.deepEqual(misses, []);
    }
  }
  assertNear(played.frame("tool", "middle", 1.5).position.z, speed * 1.5, "after the blow");
});
