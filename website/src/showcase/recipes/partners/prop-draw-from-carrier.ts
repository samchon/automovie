import { AutoMovieArchetypeBag, AutoMovieArchetypePracticeBaton } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, grip, level, offset, point, rest } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const inside = frame("bag", "inside");
  const radius = 0.014;
  return {
    actors: [{ id: "coach", x: 0, z: 0, facing: 0 }],
    props: satin([
      bench(seed),
      {
        model: AutoMovieArchetypeBag.create({
          ...AutoMovieArchetypeBag.REFERENCE.tote, id: "bag", kind: "tote", height: 0.2,
        }, seed),
        start: { in: frame("bench", "top"), place: place(-0.18, 0, -0.1).place }, fixed: true,
      },
      {
        model: AutoMovieArchetypePracticeBaton.create({
          id: "baton", model: "specimen", diameter: 2 * radius, length: 0.48, hold: 0.36, mass: 0.33,
        }, seed),
        start: { in: inside, place: place(0, 0, 0).place },
      },
    ]),
    statements: [
      stand("coach"),
      AutoMovieMotionHandling.pickUp({
        id: "draw", from: START, support: rest("baton", inside),
        grip: grip("coach", "right", frame("baton", "grip"), radius),
        closes: grasp("coach", "baton"), arrives: 0.65, loads: 0.22, holds: null,
        carry: level("baton", offset(inside, 0, 0.26, 0), 0.5), stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.bring({
        id: "show", from: mark("draw/end"), brings: [level("baton", point(-0.44, 0.96, 0.28), 0.57)],
        stays: 0.5,
      }),
    ],
    end: mark("show/end"),
    events: [
      { id: "draw/contact", label: "Find the handle" },
      { id: "draw/end", label: "Clear the tote" },
      { id: "show/brought", label: "Present the baton" },
    ],
    checks: ["Check the lower tip against the bag opening before the baton swings sideways."],
  };
}
