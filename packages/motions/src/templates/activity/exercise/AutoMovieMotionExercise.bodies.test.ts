import { AutoMovieArchetypeDumbbell, AutoMovieArchetypePart, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";

useStageCompiler();

describe("Exercises of a person", (): void => {
  test("a lunge needs a side alone, and both sides are mirror images", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const does = (side: AutoMovieBodySide) => playActs({
      bodies: [body],
      statements: [AutoMovieMotionExercise.exercise({ id: "set", from: STAGE_START, body: "a", kind: "reverseLunge", side, still: 0.3 })],
    });
    // Where the foot that works stays, and where the other one has stepped back to.
    assertMirrored({ left: does("left"), right: does("right") }, [
      ["set/low1", "a", (side) => `${side}Heel`], ["set/low1", "a", (side) => `${otherOf(side)}ToePads`], ["set/low2", "a", (side) => `${otherOf(side)}ToePads`],
    ]);
  });

  test("a repeated curl meets every statement at its seconds", (): void => {
    const body = placeAthlete("a", "f-average", "grip");
    const played = playActs({
      bodies: [body],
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
          body: "a", kind: "curl", side: "right", still: 0.2, count: 2,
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
      statements: [AutoMovieMotionExercise.exercise({ id: "plank", from: STAGE_START, body: "a", kind: "plank", side: "right", still: 0.2 })],
    });
    assert.ok(planked.second("plank/held") > planked.second("plank/still"), "floor plank reaches held");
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
        id: "sit", from: STAGE_START, body: "a", kind: "wallSit", side: "right", still: 0.2,
        on: { site: onPart("wall", "face") },
      })],
    });
    const seated: number = onThing.second("sit/seated");
    assert.ok(onThing.second("sit/release") > seated && onThing.second("sit/stood") > onThing.second("sit/release"), "wallSit beat order");
    assertNear(distanceOf(onThing.frame("a", "lowerBack", seated).position, onThing.frame("a", "lowerBack", onThing.second("sit/release")).position), 0, "back holds on wall during wallSit", 0.03);
  });
});
