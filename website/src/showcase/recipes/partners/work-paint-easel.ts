import { AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypePalette } from "@automovie/archetypes";

import { type ISceneRecipe, frame, mark, place, stand } from "../../catalog/stage";
import { offset } from "./handling";
import { satin } from "./satin";
import { look } from "./social";
import { hold, stroke } from "./tools";

export function recipe(_seed: number): ISceneRecipe {
  const canvas = frame("easel", "canvas");
  return {
    actors: [{ id: "painter", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeEasel.create({ ...AutoMovieArchetypeEasel.REFERENCE, id: "easel" }),
        start: place(-0.1, 0, 0.68, 180), fixed: true,
      },
      { model: AutoMovieArchetypePalette.create({ id: "palette", kind: "palette" }) },
      { model: AutoMovieArchetypeCraftTool.create({ id: "brush", kind: "paintbrush" }) },
    ]),
    statements: [
      stand("painter"), look("painter", canvas),
      hold("painter", "left", frame("palette", "grip")),
      hold("painter", "right", frame("brush", "grip")),
      stroke(frame("brush", "tip"), offset(canvas, -0.14, 0, 0.08), [
        offset(canvas, 0.12, 0, -0.08), offset(canvas, 0.04, 0.05, 0.04),
      ], 3, 1.1),
    ],
    end: mark("work/end", 0.32),
    events: [
      { id: "work/ready", label: "Touch the brush to the canvas" },
      { id: "work/done", label: "Finish the third stroke" },
    ],
    camera: { eye: { x: -2.1, y: 1.75, z: -1.3 }, target: { x: 0, y: 1.21, z: 0.4 } },
    checks: ["Check that each return lifts clear of the canvas while the palette stays in the other hand."],
  };
}
