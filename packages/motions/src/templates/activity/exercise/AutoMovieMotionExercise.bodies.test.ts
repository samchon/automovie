import { AutoMovieArchetypeDumbbell, AutoMovieArchetypePart, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMirrored } from "../../../internal/test/staging/assertMirrored";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

useStageCompiler();

const GROUND = underFeet("a", STAGE_START);

describe("Exercises of a person", (): void => {
  test("lunges of both sides are mirror images", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const does = (side: AutoMovieBodySide) => playActs({
      bodies: [body],
      statements: [AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", ground: GROUND, kind: "reverseLunge", side, still: 0.3, count: 2, overlap: 0.2 })],
    });
    // Where the foot that works stays, and where the other one has stepped back to.
    assertMirrored({ left: does("left"), right: does("right") }, [
      ["set/low1", "a", (side) => `${side}Heel`], ["set/low1", "a", (side) => `${otherOf(side)}ToePads`], ["set/low2", "a", (side) => `${otherOf(side)}ToePads`],
    ]);
  });

  test("a repeated curl meets every statement and keeps the moving arm at a cut during the second lift", (): void => {
    const body = placeAthlete("a", "f-average", "grip");
    const act = { id: "set", from: STAGE_START, body: "a", ground: GROUND, kind: "curl", side: "right", still: 0.3, count: 2, overlap: 0.2 } as const;
    const played = playActs({ bodies: [body], statements: [AutoMovieMotionExercise.exercise(act)] });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertNear(played.second("set/ready"), 1.1, "ready");
    assertNear(played.second("set/effort1"), 2.1, "effort1");
    assertNear(played.second("set/back1"), 3.5, "back1");
    assertNear(played.second("set/effort2"), 4.8, "effort2");
    assertNear(played.second("set/back2"), 6.2, "back2");
    // Independent schedule of the two-repetition curl from the authored constants:
    // still 0.3, entry 0.8, two repetitions of 1, 0.2, 1.2, 0.3, and the return 0.8.
    const schedule = [
      ["begin", 0], ["still", 0.3], ["ready", 1.1],
      ["effort1", 2.1], ["held1", 2.3], ["back1", 3.5], ["rest1", 3.8],
      ["effort2", 4.8], ["held2", 5], ["back2", 6.2], ["rest2", 6.5],
      ["stood", 7.3], ["end", 7.3],
    ] as const;
    const ordered = [...schedule].sort(([a, at], [b, bt]) => at - bt || (a < b ? -1 : a > b ? 1 : 0));
    const order = ordered.map(([name]) => `set/${name}`);
    assertEventOrder(played, order);
    const authored = secondsOf(AutoMovieMotionExercise.exercise(act));
    const names = schedule.slice(1).map(([name]) => name);
    names.sort((a, b) => authored(a) - authored(b) || (a < b ? -1 : a > b ? 1 : 0));
    assert.deepEqual(["set/begin", ...names.map((name) => `set/${name}`)], order);
    for (const name of names) assertNear(played.second(`set/${name}`), authored(name), `set/${name} at its declared second`, 0.001);
    for (const [name, second] of schedule) assertNear(played.second(`set/${name}`), second, `set/${name} at its authored second`, 0.001);
    assert.deepEqual(played.motion.events
      .filter(({ kind, statement }) => kind === "instant" && statement.path[0] === "set" && statement.path.length === 2)
      .map(({ statement }) => statement.path.join("/")), order, "no extra direct action instant events");
    // From the way into the set to its passes, from one pass to the next, and out of the last one.
    assertActJoins(played, "a", [null, "rightPalm"], ["set/ready", "set/effort1", "set/back1", "set/effort2", "set/back2"]);
    // Calling the set off leaves the planned moments, including the return at 7.3 s.
    const second = 4.3;
    const cut = playActs({
      seconds: played.second("set/end"), bodies: [body],
      statements: [AutoMovieMotionExercise.exercise({ ...act, until: { ...STAGE_START, offset: second } })],
    });
    assertNear(cut.motion.interval.end, played.second("set/end"), "stage covers the planned end");
    const events = cut.motion.events.filter(({ kind, statement }) => kind !== "instant" && statement.path[0] === "set");
    assert.ok(events.some((event) => event.second === second && event.kind === "end"), "release at the cut");
    assert.deepEqual(events.filter((event) => event.second > second), []);
    const hand = (play: typeof played, time: number) => play.frame("a", "rightPalm", time, "left").position;
    const end = hand(played, second);
    assert.ok(distanceOf(hand(played, second - 0.01), end) > 0.001, "the hand still moves");
    assertNear(distanceOf(hand(cut, second), end), 0, "palm when interrupted", 0.001);
    assertNear(distanceOf(cut.frame("a", "rightPalm", second).position, end), 0, "palm after interruption", 0.001);
    const moving = velocityAt(played, "a", "rightPalm", second, "left");
    for (const side of ["left", "right"] as const)
      assertNear(distanceOf(velocityAt(cut, "a", "rightPalm", second, side), moving), 0, `palm velocity from the ${side}`, 0.001);
  });

  test("a curl goes on from another stand with a weight in its hand", (): void => {
    const body = placeAthlete("a", "f-average", "grip");
    const dumbbell = placeModel({
      // The steel handle leaves less than the minimum head radius of 17 mm.
      // Retain that radius and the original head thickness of 0.9 radii.
      declaration: AutoMovieArchetypePart.model("weight", AutoMovieArchetypePart.use(
        AutoMovieArchetypeDumbbell.part({ handle: 0.13, diameter: 0.034, headDiameter: 0.034, headWidth: 0.0153, massKg: 1 }),
        { seed: 1 },
      )), at: ORIGIN,
    });
    const { start: _weightStart, ...looseDumbbell } = dumbbell.body;
    const floor = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
    const { footing } = standsOn({ body: "a", stood: STAGE_START });
    const [firstFoot, ...otherFeet] = SIDES.flatMap((side) => FOOT_PARTS.map((part): IAutoMovieMotionJoin => {
      const { from: _f, to: _t, sets: _s, ...join } = footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null });
      return join;
    }));
    const loaded = playActs({
      bodies: [floor, body, looseDumbbell], declarations: [dumbbell.declaration],
      statements: [
        AutoMovieMotionContact.bear({ id: "waits", from: STAGE_START, lasts: 0.1, balanced: ["a"], pose: UNSTATED, ends: [firstFoot!, ...otherFeet] }),
        AutoMovieMotionContact.hold({
          ...grip.bar({ body: "a", side: "right", on: onPart("weight", "grip"), radius: 0.017, hold: "firm" }),
          id: "held", from: STAGE_START, lasts: null, lead: 0, stance: UNSTATED,
        }),
        AutoMovieMotionExercise.exercise({
          id: "loaded", from: { ...STAGE_START, offset: 0.1 }, stood: { ...STAGE_START, offset: 0.1 }, ground: onPart("ground", "top"),
          body: "a", kind: "curl", side: "right", still: 0.2, count: 2, overlap: 0.2,
          loads: { hands: { right: "weight" }, arrives: 0.1, closes: 0.2, depth: 0.002, spread: 0.015 },
        }),
      ],
    });
    assertNear(loaded.second("loaded/still"), 0.3, "stood and still offset");
    assert.ok(loaded.second("loaded/effort2") > loaded.second("loaded/effort1"), "the second repetition comes after the first");
  });

  test("a person comes down into a plank and holds it", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const planked = playActs({
      bodies: [body],
      statements: [AutoMovieMotionExercise.exercise({ id: "plank", from: STAGE_START, body: "a", ground: GROUND, kind: "plank", side: "right", still: 0.2 })],
    });
    assert.ok(planked.second("plank/held") > planked.second("plank/still"), "floor plank reaches held");
    const start = planked.second("plank/plank");
    const end = planked.second("plank/held");
    assertNear(end - start, 2, "plank hold");
    for (const site of ["leftPalm", "rightPalm", "leftToePads", "rightToePads"]) {
      const placed = planked.frame("a", site, start).position;
      assertNear(placed.y, 0, `${site} on the floor`);
      for (const second of [(start + end) / 2, end])
        assertNear(distanceOf(placed, planked.frame("a", site, second).position), 0, `${site} stays planted at ${second}`);
    }
  });

  test("the back of a person who sits at a wall stays there until it is let go", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const wall = placeModel({
      declaration: AutoMovieArchetypePart.model("wall", AutoMovieArchetypePart.use(AutoMovieArchetypeWall.part({ kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200 }))),
      at: { x: 0, y: 0, z: -0.62 }, fixed: true,
    });
    const onThing = playActs({
      bodies: [body, wall.body], declarations: [wall.declaration],
      statements: [AutoMovieMotionExercise.exercise({
        id: "sit", from: STAGE_START, body: "a", ground: GROUND, kind: "wallSit", side: "right", still: 0.2,
        on: { site: onPart("wall", "face") },
      })],
    });
    const seated: number = onThing.second("sit/seated");
    assertNear(onThing.second("sit/release") - seated, 2, "wall hold");
    assertJoined(onThing, "a", [null, "lowerBack", "upperBack"], ["sit/seated", "sit/release"]);
    assert.ok(onThing.second("sit/release") > seated && onThing.second("sit/stood") > onThing.second("sit/release"), "wallSit beat order");
    assertNear(distanceOf(onThing.frame("a", "lowerBack", seated).position, onThing.frame("a", "lowerBack", onThing.second("sit/release")).position), 0, "back holds on wall during wallSit", 0.03);
  });
});
