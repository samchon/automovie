import { AutoMovieArchetypeGardenTool, AutoMovieArchetypeRake } from "@automovie/archetypes";

import { type ISceneRecipe, frame, mark, place, stand } from "../../catalog/stage";
import { offset, point } from "./handling";
import { satin } from "./satin";
import { hold, stroke } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const grip = frame("hoe", "grip");
  return {
    actors: [{ id: "gardener", x: 0, z: 0, facing: 0 }],
    props: satin([
      { model: AutoMovieArchetypeRake.create({ id: "hoe", kind: "hoe", ...AutoMovieArchetypeRake.REFERENCE.hoe }, seed) },
      ...[0.65, 1.05, 1.45].map((z, index) => ({
        model: AutoMovieArchetypeGardenTool.create({
          id: "plant" + index, kind: "seedling", ...AutoMovieArchetypeGardenTool.REFERENCE.seedling,
        }, seed),
        start: place(0.31, 0, z), fixed: true,
      })),
    ]),
    statements: [
      stand("gardener"),
      hold("gardener", "right", grip), hold("gardener", "left", offset(grip, 0, 0, 0.32)),
      stroke(frame("hoe", "face"), point(-0.12, 0.37, 1.19), [
        point(-0.12, 0, 1.07), point(-0.12, 0, 0.69), point(-0.12, 0.22, 0.82),
      ], 3, 1.35),
    ],
    end: mark("work/end", 0.25),
    events: [
      { id: "work/ready", label: "Raise the blade beside the seedlings" },
      { id: "work/done", label: "Finish drawing the third furrow" },
    ],
    checks: ["Watch for a clean draw toward the gardener and a clear return above the bed."],
  };
}
