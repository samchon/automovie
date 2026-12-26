import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionLegs } from "@automovie/motions";

import { FREE, START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "handler", x: 0.46, z: -0.95, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeDog.create({
        ...AutoMovieArchetypeDog.REFERENCE, id: "dog",
        collar: { width: 0.032, thickness: 0.004, leadLength: 0.82, leadRadius: 0.006, side: "left", handHeight: 0.83 },
      }, seed),
      start: place(-0.51, 0, -1.15),
    }],
    statements: [
      walk("handler", {
        seconds: 0.52, arms: null, steps: [
          { side: "left", z: 0.38 }, { side: "right", z: 0.85 }, { side: "left", z: 1.31 },
          { side: "right", z: 1.76 }, { side: "left", z: 1.76 },
        ],
      }),
      AutoMovieMotionLegs.go({
        id: "trot", from: START, body: "dog", trunk: frame("dog"),
        feet: { leftFore: 0, rightHind: 0, rightFore: 0.5, leftHind: 0.5 },
        stride: { z: 0.45 }, period: 0.77, passes: 4, duty: 0.56, lift: 0.055, sinks: 0.018,
      }),
      AutoMovieMotionContact.bear({
        id: "lead", from: START, pose: FREE, balanced: [], lasts: null,
        ends: [{ a: frame("dog", "lead"), b: frame("handler", "rightPalm") }],
      }),
    ],
    end: mark("trot/end", 0.35),
    events: [
      { id: "trot/begin", label: "Dog steps out" },
      { id: "handlerWalk/land2", label: "Match strides" },
      { id: "handlerWalk/land4", label: "Slow the lead" },
      { id: "trot/end", label: "Dog stops" },
    ],
    checks: ["Watch the hand keep the same grip while the dog trots.", "Compare the diagonal paw pairs and check heel clearance."],
    camera: { eye: { x: -3.9, y: 1.34, z: 2.65 }, target: { x: 0, y: 0.83, z: 0 } },
  };
}
