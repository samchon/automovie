import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieMotionHandling, AutoMovieMotionPropActs } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, offset, point, rest } from "./handling";
import { sign, times } from "./social";

export function recipe(seed: number): ISceneRecipe {
  const start = offset(FLOOR, -0.32, 0, 0.33);
  const hand = grip("server", "right", frame("cup", "body"), 0.045);
  return {
    actors: [{ id: "server", x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeDrinkware.create({ id: "cup", kind: "cup" }, seed),
      start: { in: start, place: place(0, 0, 0).place },
    }],
    statements: [
      stand("server"),
      AutoMovieMotionHandling.pickUp({
        id: "raise", from: START, support: rest("cup", start), grip: hand,
        closes: grasp("server", "cup"), arrives: 1.1, loads: 0.28, holds: mark("raise/end"),
        carry: level("cup", point(-0.33, 1.05, 0.31), 1), stays: 0, stance: FREE,
      }),
      AutoMovieMotionPropActs.release({
        id: "drop", from: mark("raise/end"), grip: hand, lets: 0.4, opens: { bends: grasp("server", "cup").opens, arrives: 0.12 }, after: 1.1, stance: FREE,
      }),
      sign("startle", "server", "liftChin", times(0.15, 0.15, 0.3), mark("drop/open", -0.15)),
    ],
    end: mark("drop/end"),
    events: [
      { id: "raise/end", label: "Cup at waist height" },
      { id: "drop/open", label: "Fingers let go" },
      { id: "drop/end", label: "After the fall" },
    ],
    checks: ["Watch the cup leave the hand and fall freely.", "Check the floor contact in profile."],
  };
}
