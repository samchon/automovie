import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieBodySide, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { otherOf } from "../../../internal/whole-body/otherOf";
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
    const rest = playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], compiler: compiler!, statements: [] });
    const rightPalm = rest.frame("a", "rightPalm", 0).position;
    const dumbbell = placeBox({ id: "weight", half: { x: 0.03, y: 0.03, z: 0.06 }, mass: 1, at: rightPalm });
    const loaded = playActs({
      bodies: [body, dumbbell], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({
        id: "loaded", from: { ...STAGE_START, offset: 0.1 }, stood: { ...STAGE_START, offset: 0.1 }, ground: worldAt(ORIGIN),
        body: "a", kind: "curl", side: "right", still: 0.2, count: 2, alternates: true,
        loads: { hands: { right: "weight" }, arrives: 0.1, closes: 0.1 },
      })],
    });
    assertNear(loaded.second("loaded/still"), 0.3, "stood and still offset");
    assert.ok(loaded.second("loaded/effort2") > loaded.second("loaded/effort1"), "alternating repetitions ordered");

    const planked = playActs({
      bodies: [body], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({ id: "plank", from: STAGE_START, body: "a", kind: "plank", side: "right", still: 0.2 })],
    });
    assert.ok(planked.second("plank/held") > planked.second("plank/still"), "floor plank reaches held");

    const wall = placeBox({ id: "wall", half: { x: 0.6, y: 1.2, z: 0.05 }, mass: null, at: { x: 0, y: 1.2, z: -0.35 } });
    const onThing = playActs({
      bodies: [body, wall], declarations: [declaration], compiler: compiler!,
      statements: [AutoMovieMotionExercise.exercise({
        id: "sit", from: STAGE_START, body: "a", kind: "wallSit", side: "right", still: 0.2,
        on: { site: { type: "offset", from: onPart("wall", "front"), by: { position: { x: 0, y: -0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      })],
    });
    const seated: number = onThing.second("sit/seated");
    assert.ok(onThing.second("sit/release") > seated && onThing.second("sit/stood") > onThing.second("sit/release"), "wallSit beat order");
    assertNear(distanceOf(onThing.frame("a", "lowerBack", seated).position, onThing.frame("a", "lowerBack", onThing.second("sit/release")).position), 0, "back holds on wall during wallSit", 0.03);
  });
});
