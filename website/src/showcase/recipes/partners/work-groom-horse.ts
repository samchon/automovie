import { AutoMovieArchetypeGroomingBrush, AutoMovieArchetypeHorse } from "@automovie/archetypes";

import { type ISceneRecipe, frame, mark, place, stand } from "../../catalog/stage";
import { offset } from "./handling";
import { satin } from "./satin";
import { look } from "./social";
import { hold, stroke } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const flank = frame("horse", "rightGroom");
  return {
    actors: [{ id: "groom", x: -0.79, z: 0, facing: 90 }],
    props: satin([
      {
        model: AutoMovieArchetypeHorse.create({ ...AutoMovieArchetypeHorse.REFERENCE, id: "horse" }, seed),
        fixed: true, start: place(0, 0, 0),
      },
      { model: AutoMovieArchetypeGroomingBrush.create({ ...AutoMovieArchetypeGroomingBrush.REFERENCE, id: "brush" }, seed) },
    ]),
    statements: [
      stand("groom"), look("groom", flank), hold("groom", "right", frame("brush", "grip")),
      stroke(frame("brush", "face"), offset(flank, -0.13, 0, 0.07), [
        flank, offset(flank, 0.15, 0, -0.09), offset(flank, 0.04, 0.08, 0),
      ], 4, 1.12),
    ],
    end: mark("work/end", 0.35),
    camera: { eye: { x: -3.5, y: 1.82, z: 2.85 }, target: { x: -0.29, y: 1.15, z: 0.14 } },
    events: [
      { id: "work/ready", label: "Set the brush against the flank" },
      { id: "work/done", label: "Finish four strokes" },
    ],
    checks: ["Watch the brush lift from the coat on each return."],
  };
}
