import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieMotionSeat } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "reader", x: 0.26, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeSeat.create({ id: "bench", kind: "backlessBench", places: 2, mass: 9 }, seed),
      start: place(0, 0, -0.51), fixed: true,
    }],
    statements: [
      AutoMovieMotionSeat.sit({
        id: "rest", body: "reader", from: START, seconds: 1.9, leans: 0.12,
        on: { type: "offset", from: frame("bench", "seat"), by: place(0.26, 0, -0.15).place },
      }),
    ],
    end: mark("rest/end", 1.2),
    events: [
      { id: "rest/lowers", label: "Hinge forward" },
      { id: "rest/sits", label: "Weight on the open seat" },
    ],
    checks: ["Watch the trunk stay balanced without a backrest.", "Inspect clearance along the near edge."],
  };
}
