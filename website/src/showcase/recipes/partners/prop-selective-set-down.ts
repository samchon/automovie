import { AutoMovieArchetypeClipboard, AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, glassOnWood, grip, level, offset, point, rest, withdraw } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const top = frame("bench", "stack");
  const glass = offset(top, -0.33, 0, -0.1);
  const board = offset(top, 0.25, 0, -0.05);
  return {
    actors: [{ id: "clerk", x: 0, z: 0, facing: 0 }],
    props: satin([
      bench(seed),
      { model: AutoMovieArchetypeClipboard.create({ id: "board" }, seed), start: { in: board, place: place(0, 0, 0).place } },
      {
        model: AutoMovieArchetypeDrinkware.create({ id: "glass", kind: "glass", diameter: 0.07, mass: 0.2 }, seed),
        start: { in: glass, place: place(0, 0, 0).place },
      },
    ]),
    statements: [
      stand("clerk"),
      AutoMovieMotionHandling.pickUp({
        id: "retain", from: START, support: rest("board", board),
        grip: grip("clerk", "left", frame("board", "grip")),
        closes: grasp("clerk", "board", "left"), arrives: 0.55, loads: 0.23, holds: null,
        carry: level("board", point(0.28, 1.15, 0.32), 0.65), stays: null, stance: FREE,
      }),
      AutoMovieMotionHandling.pickUp({
        id: "select", from: mark("retain/end"), support: glassOnWood("glass", glass),
        grip: grip("clerk", "right", frame("glass", "body"), 0.035),
        closes: grasp("clerk", "glass"), arrives: 0.58, loads: 0.25, holds: mark("return/leaves"),
        carry: level("glass", point(-0.25, 1.05, 0.42), 0.45), stays: 0, stance: FREE,
      }),
      AutoMovieMotionHandling.putDown({
        id: "return", from: mark("select/end"), grip: null,
        place: glassOnWood("glass", offset(top, -0.09, 0, -0.14)),
        arrives: 0.65, releases: 0.2, opens: null, returns: withdraw("clerk", "right"),
        stays: null, stance: FREE,
      }),
    ],
    end: mark("return/end", 0.3),
    events: [
      { id: "retain/lifts", label: "Take the clipboard" },
      { id: "select/end", label: "Both items in hand" },
      { id: "return/leaves", label: "Release only the glass" },
    ],
    checks: ["Keep the clipboard in view while the other hand sets the glass on the bench."],
  };
}
