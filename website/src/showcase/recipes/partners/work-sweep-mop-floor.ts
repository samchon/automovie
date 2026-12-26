import { AutoMovieArchetypeMop } from "@automovie/archetypes";

import { type ISceneRecipe, frame, mark } from "../../catalog/stage";
import { point, walkWith } from "./handling";
import { satin } from "./satin";
import { hold, stroke } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const mop = AutoMovieArchetypeMop.REFERENCE;
  return {
    actors: [{ id: "cleaner", x: 0, z: 0, facing: 0 }],
    props: satin([{ model: AutoMovieArchetypeMop.create({ id: "mop", ...mop }, seed) }]),
    statements: [
      hold("cleaner", "left", frame("mop", "upperGrip"), mop.shaftDiameter / 2),
      hold("cleaner", "right", frame("mop", "lowerGrip"), mop.shaftDiameter / 2),
      stroke(frame("mop", "face"), point(-0.38, 0, 0.74), [
        point(0, 0, 0.89), point(0.38, 0, 0.74), point(0, 0, 0.67),
      ], 3, 1.24),
      walkWith("cleaner", [], mark("work/ready"), 0.32),
    ],
    end: mark("work/end", 0.35),
    events: [
      { id: "work/ready", label: "Lower the mop" },
      { id: "walk/land2", label: "Step into the sweep" },
      { id: "work/done", label: "Finish the last pass" },
    ],
    checks: ["Watch the hinge turn while the pad stays flat on the floor."],
  };
}
