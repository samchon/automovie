import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieMotionKneel, AutoMovieMotionReach } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "inspector", x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeBox.create({ id: "parcel", ...AutoMovieArchetypeBox.REFERENCE }, seed),
      fixed: true, start: place(0.1, 0, 0.66),
    }],
    statements: [
      AutoMovieMotionKneel.crouch({
        id: "bend", body: "inspector", from: START, low: "half", braced: true,
        seconds: { lowers: 0.85, holds: 1.4, rises: 0.92 },
      }),
      AutoMovieMotionReach.look({
        id: "inspect", from: START, frame: frame("inspector", "head"), toward: frame("parcel"),
        axis: { x: 0, y: 0, z: 1 }, within: 5, arrives: mark("bend/lowest"), lasts: mark("bend/kept"),
      }),
    ],
    end: mark("bend/stood", 0.3),
    events: [
      { id: "bend/lowest", label: "Read the parcel" },
      { id: "bend/kept", label: "Finish inspecting" },
      { id: "bend/stood", label: "Back upright" },
    ],
    checks: ["Inspect head direction toward the carton.", "Check both heels stay on the floor."],
  };
}
