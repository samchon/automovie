import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { clockOf } from "../../../internal/test/staging/clockOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

const start = { id: "greet", from: STAGE_START };
const hands = { a: onPart("a", "hand"), b: onPart("b", "hand") };
const sign = { coordinate: { body: "a", of: "finger" }, value: 25 };
const place = { end: hands.a, target: onPart("table", "mark"), stance: UNSTATED };
const look = { frame: onPart("a", "eye"), axis: { x: 0, y: 1, z: 0 }, toward: onPart("b", "face"), within: 2 };
const draw = () => ({ type: "drawn", law: "even", mean: 0.4, deviation: 0.05, per: "occurrence" } as const);
const social = (id: string) => at("@Social/" + id);
const bounds = (group: IAutoMovieStagingGroup, path: string) => findStatement(group, path, "instant").bounds;
const tied = (group: IAutoMovieStagingGroup, path: string, beat: string) =>
  assert.deepEqual(bounds(group, path)?.at(-1), { after: social(beat), least: 0, most: 0 }, path);

test("the stamp starts at the end of the shake and releases the hook on its own clock", () => {
  const stamps = draw(), presses = draw();
  const thumb = { lead: 0.75, friction: 0.45, tolerance: { distance: 0.002, angle: 1 }, begin: { over: 0.08 } };
  const input: AutoMovieMotionSocial.IPinkyPromise = {
    ...start, offers: null, receives: UNSTATED, arrives: 0.45, bearings: [], balanced: [], returns: [],
    hook: { clasp: hands, closes: [], loads: 0.1, shake: null }, stamps, presses,
    stamp: { a: onPart("a", "thumb"), b: onPart("b", "thumb") },
  };
  const plain = assertCutDeclaration(AutoMovieMotionSocial.pinkyPromise, input);
  const promise = assertCutDeclaration(AutoMovieMotionSocial.pinkyPromise, { ...input, stamp: { ...input.stamp, ...thumb } });
  tied(promise, "way/stamps/begin", "hooks/shaken");
  tied(promise, "stamped", "way/stamps/contact");
  tied(promise, "leaves", "way/stamps/end");
  tied(promise, "way/hooks/leaves", "leaves");
  tied(promise, "end", "way/hooks/end");
  assert.equal(bounds(promise, "way/stamps/contact")?.[0]?.prefers, stamps);
  assert.equal(bounds(promise, "way/stamps/end")?.[0]?.prefers, presses);
  const stamp = findStatement(promise, "way/stamps/way/holds", "relation");
  assert.deepEqual(stamp.a, onPart("a", "thumb"));
  assert.deepEqual(stamp.b, facing(onPart("b", "thumb")));
  assert.deepEqual([stamp.lead, stamp.friction, stamp.tolerance], [0.75, 0.45, thumb.tolerance]);
  assert.deepEqual(stamp.begin, { over: 0.08, approach: { from: at("@Contact/begin") } });
  assert.deepEqual(findStatement(promise, "way/hooks", "group"), findStatement(plain, "way/hooks", "group"));
  const original = findStatement(plain, "way/stamps/way/holds", "relation");
  assert.deepEqual(stamp, { ...original, ...thumb, begin: { ...original.begin, ...thumb.begin } });
});

test("changing the sign opening keeps the same pump, reveal and release dependencies", () => {
  const reveal = (opens: number) => {
    const group = assertCutDeclaration(AutoMovieMotionSocial.rockPaperScissors, {
      ...start, stance: UNSTATED, places: [place], signs: [sign], opens, stays: 0.3, returns: [],
      pumps: {
        period: { least: 0.4, most: 0.4 }, count: 3, touches: [],
        places: [{ end: hands.a, target: place.target, share: 1, sets: null }],
      },
    });
    tied(group, "thrown", "way/pumps/end");
    assert.deepEqual(bounds(group, "shown"), [{ after: social("thrown"), least: 0, prefers: opens }]);
    assert.deepEqual(bounds(group, "leaves"), [{ after: social("shown"), least: 0.3, most: 0.3 }]);
    for (const child of ["signs", "places0"]) {
      tied(group, "way/" + child + "/begin", "thrown");
      tied(group, "way/" + child + "/arrival", "shown");
      tied(group, "way/" + child + "/end", "leaves");
    }
    return group.statements.filter(({ id }) => id !== "shown");
  };
  assert.deepEqual(reveal(0.2), reveal(0.6));
});

test("the next clasp waits for release while a draw starts at contact", () => {
  const first = draw(), second = draw(), loads = draw();
  const beat: AutoMovieMotionSocial.ISecretHandshake.IBeat = {
    meets: [{ grip: hands, closes: null }], arrives: first, loads: 0.1, stays: 0.45,
    draws: [{ ...place, arrives: 0.22 }], pose: UNSTATED,
  };
  const group = assertCutDeclaration(AutoMovieMotionSocial.secretHandshake, {
    ...start, stance: UNSTATED, beats: [beat, { ...beat, arrives: second, loads, stays: 0.6, draws: [] }], returns: [],
  });
  tied(group, "way/beats0/begin", "begin");
  tied(group, "way/draws0Part0/begin", "contact0");
  tied(group, "way/draws0Part0/end", "leaves0");
  tied(group, "way/beats1/begin", "leaves0");
  for (const [i, arrival] of [first, second].entries()) {
    const path = "way/beats" + i;
    assert.equal(bounds(group, path + "/contact")?.[0]?.prefers, arrival);
    const closed = bounds(group, path + "/closed")?.[0];
    assert.deepEqual(closed?.after, at("@Grappling/contact"));
    assert.equal(closed?.least, i === 0 ? 0.1 : loads);
    assert.equal(closed?.most, i === 0 ? 0.1 : loads);
    const stays = i === 0 ? 0.45 : 0.6;
    assert.deepEqual(bounds(group, "leaves" + i), [{ after: social("contact" + i), least: stays, most: stays }]);
    tied(group, "contact" + i, path + "/contact");
    tied(group, path + "/leaves", "leaves" + i);
  }
  assert.deepEqual(bounds(group, "end"), [{ after: social("leaves1"), least: 0 }]);
});

test.each(["throw", "clasp", "peek"] as const)("%s waits for both returns from release and keeps their targets separate", (kind) => {
  const returns = [
    { ...place, target: onPart("table", "left"), arrives: draw() },
    { ...place, end: hands.b, target: onPart("table", "right"), arrives: draw() },
  ];
  const common = { ...start, stance: UNSTATED, returns };
  const group = kind === "throw"
    ? AutoMovieMotionSocial.rockPaperScissors({
      ...common, places: [place], signs: [sign], opens: 0.2, stays: 0.3,
      pumps: { period: { least: 0.4, most: 0.4 }, count: 2, touches: [], places: [{ end: hands.a, target: place.target, share: 1, sets: null }] },
    })
    : kind === "clasp"
      ? AutoMovieMotionSocial.secretHandshake({
        ...common, beats: [{ meets: [{ grip: hands, closes: null }], arrives: 0.5, loads: 0.1, stays: 0.3, draws: [], pose: UNSTATED }],
      })
      : AutoMovieMotionSocial.peek({ ...common, leans: { ...place, arrives: 0.5 }, looks: [look], rests: [], stays: 0.3 });
  const release = kind === "clasp" ? "leaves0" : "leaves";
  assert.deepEqual(bounds(group, "end"), [release, "way/returns0/arrival", "way/returns1/arrival"].map((id) => ({ after: social(id), least: 0 })));
  for (const [i, { end, target, arrives }] of returns.entries()) {
    const path = "way/returns" + i;
    tied(group, path + "/begin", release);
    assert.equal(bounds(group, path + "/arrival")?.[0]?.prefers, arrives);
    const { aim } = findStatement(group, path + "/way/arrives", "goal");
    assert.ok(aim.type === "frame");
    assert.deepEqual([aim.frame, aim.in], [end, target]);
  }
});

test("one drawn share of the flight sets the contact and the pose of both jumpers", () => {
  const jump = (body: string): AutoMovieMotionSocial.IChestBump.IJump => {
    const feet = [{ a: onPart("ground", "top"), b: onPart(body, "foot") }];
    return { leaves: feet, lands: feet, turns: null, low: UNSTATED, air: UNSTATED };
  };
  const shares = [1, 2].map((seed) => {
    const bump = AutoMovieMotionSocial.chestBump({
      ...start, jumps: [jump("a"), jump("b")], meets: [{ a: onPart("a", "chest"), b: onPart("b", "chest") }],
      crouches: 0.3, pushes: 0.2, flies: 0.4, dwell: 0.01, lasts: 0.5,
      share: { type: "drawn", law: "even", mean: 0.5, deviation: 0.3, per: "occurrence", seed },
    });
    const { played, errors } = drawActs({ seconds: 1.5, bodies: [GROUND], statements: [clockOf(bump)] });
    assert.deepEqual(errors, []);
    const contact = played.second("greet/contact");
    for (const path of ["jumps0/air", "jumps1/air", "meets0/contact"])
      assertNear(played.second("greet/way/" + path), contact, path, 1e-6);
    return (contact - played.second("greet/leave")) / 0.4;
  });
  for (const share of shares) assert.ok(share >= 0.2 && share <= 0.8, JSON.stringify(shares));
  assert.notEqual(shares[0], shares[1], "each seed draws its own share");
});

test("changing the arm departure leaves the crowd path and its narrowing pose intact", () => {
  const { steps } = walkerSteps({ legs: 4, height: 0.52, speed: 0.24, passes: 2 });
  const pass = (begins: number) => {
    const group = assertCutDeclaration(AutoMovieMotionSocial.crowdNavigate, {
      ...start, steps, gaps: [], shows: [{ begins: 0.2, bends: [sign], arrives: 0.4, lasts: 0.3 }],
      parts: [{ ...hands, begins, arrives: 0.3, lasts: 0.15 }],
    });
    tied(group, "end", "way/walks/end");
    tied(group, "way/shows0/begin", "showsFrom0");
    tied(group, "way/parts0/begin", "partsFrom0");
    assert.deepEqual(bounds(group, "way/partsFrom0"), [{ after: social("begin"), least: 0, prefers: begins }]);
    const way = findStatement(group, "way", "group");
    return way.statements.filter(({ id }) => id !== "partsFrom0");
  };
  assert.deepEqual(pass(0.1), pass(0.5));
});

test.each(["speaker", "take", "peek"] as const)("%s keeps the eye axis, angle allowance and choice of coordinates on the look alone", (kind) => {
  const points = (eye: AutoMovieMotionSocial.IAttends) => {
    const group = kind === "speaker"
      ? AutoMovieMotionSocial.turnToSpeaker({ ...start, pivot: null, lasts: 0.4, looks: [{ ...eye, begins: 0, arrives: 1 }] })
      : kind === "take"
        ? AutoMovieMotionSocial.doubleTake({ ...start, takes: [{ looks: [eye], arrives: 1, stays: 0.4, shows: null }] })
        : AutoMovieMotionSocial.peek({ ...start, stance: UNSTATED, leans: { ...place, arrives: 1 }, looks: [eye], stays: 0.4, rests: [], returns: [] });
    const path = kind === "take" ? "way/looks0Part0" : "way/looks0";
    return findStatement(group, path + "/way/points", "goal");
  };
  const base = points(look);
  const by = [{ body: "a", of: "eye", axis: "yaw" }];
  const approach = { from: at("start", 0.2), overlap: draw() };
  assert.deepEqual(points({ ...look, rank: 425 }), { ...base, rank: 425 });
  assert.deepEqual(points({ ...look, by }), { ...base, by });
  const delayed = points({ ...look, approach });
  assert.deepEqual(delayed, { ...base, approach });
  assert.equal(delayed.approach?.overlap, approach.overlap);
  for (const axis of [look.axis, { x: 0, y: 0, z: 1 }]) {
    const within = draw();
    const goal = points({ ...look, axis, within });
    assert.deepEqual(goal, {
      ...base,
      aim: {
        type: "measure", within: { least: 0, most: within },
        measure: {
          type: "angle", a: look.frame, axisA: axis,
          b: { type: "aimed", from: look.frame, axis, toward: look.toward }, axisB: axis,
        },
      },
    });
    assert.ok(goal.aim.type === "measure");
    assert.equal(goal.aim.within.most, within);
  }
});

test("the speaker is faced at the last arrival even when the first look has the longer delay", () => {
  const group = assertCutDeclaration(AutoMovieMotionSocial.turnToSpeaker, {
    ...start, pivot: null, lasts: 0.4, looks: [
      { ...look, begins: 0.3, arrives: 0.45 }, { ...look, frame: onPart("a", "head"), begins: 0, arrives: 0.55 },
    ],
  });
  assert.deepEqual(bounds(group, "faced"), [
    { after: social("way/looks0/arrival"), least: 0 }, { after: social("way/looks1/arrival"), least: 0 },
  ]);
  for (const i of [0, 1]) {
    tied(group, "way/looks" + i + "/begin", "looksFrom" + i);
    tied(group, "way/looks" + i + "/end", "end");
  }
  assert.deepEqual(bounds(group, "end"), [{ after: social("faced"), least: 0, prefers: 0.4 }]);
});

test("the second look starts at release and retargeting it leaves the first look and both clocks intact", () => {
  const take = (name: string) => {
    const toward = onPart(name, "face");
    const group = assertCutDeclaration(AutoMovieMotionSocial.doubleTake, {
      ...start, takes: [
        { looks: [look], arrives: 0.45, stays: 0.3, shows: null },
        { looks: [{ ...look, toward }], arrives: 0.5, stays: 0.2, shows: { bends: [sign], arrives: 0.25 } },
      ],
    });
    tied(group, "way/looks1Part0/begin", "leaves0");
    tied(group, "way/looks1Part0/arrival", "arrival1");
    tied(group, "way/shows1/begin", "leaves0");
    tied(group, "way/shows1/end", "leaves1");
    tied(group, "end", "leaves1");
    const { aim } = findStatement(group, "way/looks1Part0/way/points", "goal");
    assert.ok(aim.type === "measure" && aim.measure.type === "angle" && aim.measure.b.type === "aimed");
    assert.deepEqual(aim.measure.b.toward, toward);
    return [group.statements.filter(({ type }) => type === "instant"), findStatement(group, "way/looks0Part0", "group"), findStatement(group, "way/shows1", "group")];
  };
  assert.deepEqual(take("visitor"), take("speaker"));
});

test("a peek shares the lean and release clock with the gaze and rest even without a return", () => {
  const forward = draw(), hold = draw();
  const group = assertCutDeclaration(AutoMovieMotionSocial.peek, {
    ...start, stance: UNSTATED, leans: { ...place, arrives: forward }, looks: [look], stays: hold,
    rests: [hands], returns: [],
  });
  assert.equal(bounds(group, "out")?.[0]?.prefers, forward);
  assert.equal(bounds(group, "leaves")?.[0]?.least, hold);
  assert.equal(bounds(group, "leaves")?.[0]?.most, hold);
  for (const [child, arrival] of [["leans", "arrival"], ["looks0", "arrival"], ["rests0", "contact"]] as const) {
    tied(group, "way/" + child + "/" + arrival, "out");
    tied(group, "way/" + child + "/end", "leaves");
  }
  assert.deepEqual(bounds(group, "end"), [{ after: social("leaves"), least: 0 }]);
});
