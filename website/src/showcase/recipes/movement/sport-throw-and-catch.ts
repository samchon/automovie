import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import { AutoMovieMotionThrowing } from "@automovie/motions";

import { FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { ballContact } from "./ballContact";
import { point } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [
      { id: "thrower", x: 0, z: -1.72, facing: 0 },
      { id: "catcher", x: 0, z: 1.72, facing: 180 },
    ],
    props: [{ model: AutoMovieArchetypeBall.create({ id: "ball", kind: "handball" }, seed), start: place(-0.29, 1.11, -1.45) }],
    statements: [
      stand("thrower"),
      stand("catcher"),
      AutoMovieMotionThrowing.throwObject({
        ...FREE, id: "pass", from: START, preparation: 0.86, delivery: 0.4, finish: 0.33,
        thrown: frame("ball", "grip"), grips: [{ a: frame("thrower", "rightPalm"), b: ballContact("behind") }],
        windup: { type: "place", release: point(-0.22, 1.58, -1.23), turn: { x: -0.18, y: 0.18, z: -0.75 } },
        leaves: { type: "place", target: point(0, 1.29, 1.16), arrives: 0.66 },
        goes: null, guides: [], opens: null, returns: [],
      }),
      AutoMovieMotionThrowing.catchObject({
        id: "catch", from: mark("pass/turn"), goes: null, stance: FREE,
        holds: [
          { grip: { a: frame("catcher", "leftPalm"), b: ballContact("right") }, closes: null },
          { grip: { a: frame("catcher", "rightPalm"), b: ballContact("left") }, closes: null },
        ],
        arrives: mark("pass/arrival"), loads: 0.16, lasts: null,
        gives: { end: frame("ball", "grip"), target: point(0, 1.16, 1.43), arrives: 0.29, stance: FREE },
      }),
    ],
    end: mark("catch/end", 0.45),
    events: [
      { id: "pass/turn", label: "Windup" },
      { id: "pass/release", label: "Release" },
      { id: "catch/contact", label: "Hands meet the ball" },
      { id: "catch/end", label: "Arms absorb the pass" },
    ],
    checks: ["Inspect the ball between the hands at first contact.", "Compare hand speed before and after the catch."],
    camera: { eye: { x: 4.9, y: 1.37, z: 0.55 }, target: { x: 0, y: 1, z: 0 } },
  };
}
