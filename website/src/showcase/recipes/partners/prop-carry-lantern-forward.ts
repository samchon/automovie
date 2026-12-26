import { AutoMovieArchetypeLantern } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, offset, rest, walkWith } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const start = offset(FLOOR, -0.28, 0, 0.32);
  const wire = AutoMovieArchetypeLantern.REFERENCE.wire;
  return {
    actors: [{ id: "guide", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeLantern.create({ id: "lamp", ...AutoMovieArchetypeLantern.REFERENCE }, seed),
      start: { in: start, place: place(0, 0, 0).place },
    }]),
    statements: [
      stand("guide", mark("raise/end")),
      AutoMovieMotionHandling.pickUp({
        id: "raise", from: START, support: rest("lamp", start),
        grip: grip("guide", "right", frame("lamp", "grip"), wire / 2),
        closes: grasp("guide", "lamp"), arrives: 0.95, loads: 0.25, holds: null,
        carry: level("lamp", offset(frame("guide"), -0.23, 0.1, 0.48), 0.98), stays: null, stance: FREE,
      }),
      walkWith("guide", ["lamp"], mark("raise/end"), 1.2),
    ],
    end: mark("walk/settled", 0.36),
    events: [
      { id: "raise/contact", label: "Take the bail" },
      { id: "raise/end", label: "Raise the lantern" },
      { id: "walk/land3", label: "Lead with the light" },
    ],
    checks: ["Check the wire in the hand and the upright lantern ahead of the moving guide."],
  };
}
