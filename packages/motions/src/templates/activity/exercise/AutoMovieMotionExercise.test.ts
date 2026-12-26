import { AutoMovieArchetypeDumbbell, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieBodySide, IAutoMovieNumberSum, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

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

/** What a declared sum without any scale comes to. */
function totalOf(sum: IAutoMovieNumberSum): number {
  return sum.terms.reduce((total, { value }) => {
    assert.ok(typeof value === "number");
    return total + value;
  }, 0);
}

describe("Exercises by their names", (): void => {
  let compiler: AutoMovieCompiler | undefined;

  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });

  afterAll((): void => {
    compiler?.close();
    compiler = undefined;
  });

  test("a lunge needs a side alone, and both sides are mirror images", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const does = (side: AutoMovieBodySide) => playActs({
      bodies: [body], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "reverseLunge", side, still: 0.3 })],
    });
    // Where the foot that works stays, and where the other one has stepped back to.
    assertMirrored({ left: does("left"), right: does("right") }, [
      ["set/low1", "a", (side) => `${side}Heel`], ["set/low1", "a", (side) => `${otherOf(side)}ToePads`], ["set/low2", "a", (side) => `${otherOf(side)}ToePads`],
    ]);
  });

  test("uniform standing repetitions lower into a passage repeat cycle while lifts.since === effort stays flat", (): void => {
    const curl = AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "curl", side: "right", still: 0.3, count: 3 });
    const cycle = findStatement(curl, "way", "reps", "way", "pass");
    assert.ok(cycle.type === "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 3 });
    // A curl rises for 1 s, stays for 0.2 s, goes back in 1.2 s and rests for 0.3 s. Its pass lies at those seconds out of 2.7 s.
    const places = new Set<number>();
    JSON.stringify(cycle, (_, part) => {
      if (part?.type === "between" && part.of !== undefined) places.add(totalOf(part.share) / totalOf(part.of));
      return part;
    });
    const expected = [1 / 2.7, 1.2 / 2.7, 2.4 / 2.7];
    assert.equal(places.size, expected.length);
    [...places].sort((a, b) => a - b).forEach((place, index) => assertNear(place, expected[index]!, `place ${index} of the pass`, 1e-12));
    for (const name of ["still", "ready", "effort1", "held1", "back1", "rest1", "effort3", "back3", "stood", "end"] as const) {
      assert.ok(curl.statements.some((statement) => statement.type === "instant" && statement.id === name), `missing ${name}`);
    }

    // Per-rep heel lifts (`lifts.since === "effort"`) must keep their continuous `[back<last>, null]` contact on the flat course.
    const calf = AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "calfRaise", side: "right", still: 0.3, count: 2 });
    const calfWay = findStatement(calf, "way");
    assert.ok(calfWay.type === "group");
    assert.equal(calfWay.statements.some((statement) => statement.id === "reps"), false);
    const calfGoes = findStatement(calf, "way", "goes", "way");
    assert.ok(calfGoes.type === "group");
    assert.ok(calfGoes.statements.some((statement) =>
      statement.type === "relation"
      && statement.during.from.type === "instant"
      && statement.during.from.id === "../back2"
      && statement.during.to === null));

    const overridden = AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "curl", side: "right", still: 0.3, seconds: { effort1: 1.5 } });
    const overriddenWay = findStatement(overridden, "way");
    assert.ok(overriddenWay.type === "group");
    assert.equal(overriddenWay.statements.some((statement) => statement.id === "reps"), false);
  });

  test("lowered curl cycle compiles and plays with zero missed statements", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const played = playActs({
      bodies: [body], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "curl", side: "right", still: 0.3, count: 2 })],
    });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertNear(played.second("set/ready"), 1.1, "ready");
    assertNear(played.second("set/effort1"), 2.1, "effort1");
    assertNear(played.second("set/back1"), 3.5, "back1");
    assertNear(played.second("set/effort2"), 4.8, "effort2");
    assertNear(played.second("set/back2"), 6.2, "back2");
  });

  test("plays plank, alternating calfRaise/curl with loads, explicit ground/stood, and wallSit on a thing", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN, compiler: compiler! });
    const dumbbell = placeModel({
      declaration: AutoMovieArchetypeDumbbell.create({ id: "weight", handle: 0.13, diameter: 0.034, squat: 0.9, mass: 1 }, 1),
      at: ORIGIN, compiler: compiler!,
    });
    const { start: _weightStart, ...looseDumbbell } = dumbbell.body;
    const floor = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const { footing } = standsOn({ body: "a", stood: STAGE_START });
    const [firstFoot, ...otherFeet] = SIDES.flatMap((side) => FOOT_PARTS.map((part): IAutoMovieMotionJoin => {
      const { from: _f, to: _t, sets: _s, ...join } = footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null });
      return join;
    }));
    const loaded = playActs({
      bodies: [floor, body, looseDumbbell], declarations: [declaration, dumbbell.declaration], compiler: compiler!,
      statements: [
        AutoMovieMotionContact.bear({ id: "waits", from: STAGE_START, lasts: 0.1, balanced: ["a"], pose: UNSTATED, ends: [firstFoot!, ...otherFeet] }),
        AutoMovieMotionContact.hold({
          ...grip.bar({ body: "a", side: "right", on: onPart("weight", "grip"), radius: 0.017, hold: "firm" }),
          id: "held", from: STAGE_START, lasts: null, lead: 0, stance: UNSTATED,
        }),
        AutoMovieMotionExercise.exercise({
          id: "loaded", from: { ...STAGE_START, offset: 0.1 }, stood: { ...STAGE_START, offset: 0.1 }, ground: onPart("ground", "top"),
          body: "a", kind: "curl", side: "right", still: 0.2, count: 2, alternates: true,
          loads: { hands: { right: "weight" }, arrives: 0.1, closes: 0.2 },
        }),
      ],
    });
    assertNear(loaded.second("loaded/still"), 0.3, "stood and still offset");
    assert.ok(loaded.second("loaded/effort2") > loaded.second("loaded/effort1"), "alternating repetitions ordered");

    const planked = playActs({
      bodies: [body], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({ id: "plank", from: STAGE_START, body: "a", kind: "plank", side: "right", still: 0.2 })],
    });
    assert.ok(planked.second("plank/held") > planked.second("plank/still"), "floor plank reaches held");

    const wall = placeModel({
      declaration: AutoMovieArchetypeWall.create({ id: "wall", kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200 }),
      at: { x: 0, y: 0, z: -0.62 }, fixed: true, compiler: compiler!,
    });
    const onThing = playActs({
      bodies: [body, wall.body], declarations: [declaration, wall.declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({
        id: "sit", from: STAGE_START, body: "a", kind: "wallSit", side: "right", still: 0.2,
        on: { site: onPart("wall", "face") },
      })],
    });
    const seated: number = onThing.second("sit/seated");
    assert.ok(onThing.second("sit/release") > seated && onThing.second("sit/stood") > onThing.second("sit/release"), "wallSit beat order");
    assertNear(distanceOf(onThing.frame("a", "lowerBack", seated).position, onThing.frame("a", "lowerBack", onThing.second("sit/release")).position), 0, "back holds on wall during wallSit", 0.03);
  });
});
