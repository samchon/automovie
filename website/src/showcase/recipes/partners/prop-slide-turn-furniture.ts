import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieMotionCarrying } from "@automovie/motions";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand, turn } from "../../catalog/stage";
import { grip } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const seat: AutoMovieArchetypeSeat.ISingleParams = { id: "chair", kind: "dining", mass: 5 };
  return {
    actors: [{ id: "host", x: 0, z: 0, facing: 0 }],
    props: [{ model: AutoMovieArchetypeSeat.create(seat, seed), start: place(0, 0, 0.61) }],
    statements: [
      stand("host"),
      AutoMovieMotionCarrying.slideOnSurface({
        id: "arrange", from: START, lasts: 2.25, stance: FREE,
        grips: [grip("host", "right", frame("chair", "grip"))],
        surface: {
          a: FLOOR, b: frame("chair"),
          hold: { x: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } },
        },
        way: {
          points: [
            { place: { x: 0, y: 0, z: 0.61 } },
            { place: { x: 0.11, y: 0, z: 0.74 } },
            { place: { x: 0.24, y: 0, z: 0.76 } },
          ],
          attitude: { type: "keyed", keys: [
            { at: START, rotation: turn(0) }, { at: mark("arrange/end"), rotation: turn(38) },
          ] },
          pace: { type: "eased" },
        },
      }),
    ],
    end: mark("arrange/end", 0.48),
    events: [
      { id: "arrange/begin", label: "Take the chair back" },
      { id: "arrange/end", label: "Angle the chair into place" },
    ],
    checks: ["Check all chair feet stay on the floor as the back swings round."],
  };
}
