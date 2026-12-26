import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, glassOnWood, grip, level, offset, point } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  const station = offset(frame("bench", "stack"), -0.22, 0, -0.13);
  const diameter = 0.075;
  return {
    actors: [{ id: "server", x: 0, z: 0, facing: 0 }],
    props: [
      bench(seed),
      {
        model: AutoMovieArchetypeDrinkware.create({ id: "glass", kind: "glass", diameter, mass: 0.23 }, seed),
        start: { in: station, place: place(0, 0, 0).place },
      },
    ],
    statements: [
      stand("server"),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support: glassOnWood("glass", station),
        grip: grip("server", "right", frame("glass", "body"), diameter / 2),
        closes: grasp("server", "glass"), arrives: 0.75, loads: 0.28, holds: null,
        carry: level("glass", point(-0.2, 1.16, 0.34), 0.6), stays: null, stance: FREE,
      }),
    ],
    end: mark("lift/end", 0.5),
    camera: { eye: { x: -1.6, y: 1.3, z: 1.7 }, target: { x: -0.16, y: 1, z: 0.35 } },
    events: [
      { id: "lift/contact", label: "Palm reaches the glass" },
      { id: "lift/lifts", label: "Fingers take the weight" },
      { id: "lift/end", label: "Glass at chest height" },
    ],
    checks: ["Inspect the fingers before the base leaves the bench.", "Check for a level rim through the lift."],
  };
}
