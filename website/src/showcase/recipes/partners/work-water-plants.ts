import { AutoMovieArchetypeFlower, AutoMovieArchetypeWateringCan } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { walkWith } from "./handling";
import { satin } from "./satin";
import { hold } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const pour = (id: string, plant: string, from: typeof START) => AutoMovieMotionHandling.pour({
    id, from, lip: frame("can", "roseHead"), mouth: frame(plant), gap: 0.54, stance: FREE,
    upright: { turnX: { type: "held", value: 0 } },
    tipped: { turnX: { type: "held", value: 34 } },
    times: { approach: 0.63, tip: 0.52, flow: 0.84, right: 0.45 },
  });
  return {
    actors: [{ id: "gardener", x: 0, z: 0, facing: 0 }],
    props: satin([
      { model: AutoMovieArchetypeWateringCan.create({ ...AutoMovieArchetypeWateringCan.REFERENCE, id: "can" }, seed) },
      ...["near", "far"].map((id, index) => ({
        model: AutoMovieArchetypeFlower.create({ id, ...AutoMovieArchetypeFlower.REFERENCE }, seed),
        start: place(-0.52, 0, 0.56 + index * 0.7), fixed: true,
      })),
    ]),
    statements: [
      hold("gardener", "right", frame("can", "rearGrip")), hold("gardener", "left", frame("can", "topGrip")),
      pour("first", "near", START), walkWith("gardener", ["can"], mark("first/end"), 0.7),
      pour("second", "far", mark("walk/settled")),
    ],
    end: mark("second/end", 0.3),
    events: [
      { id: "first/tipped", label: "Tip over the first plant" },
      { id: "walk/land2", label: "Step along the bed" },
      { id: "second/tipped", label: "Water the second plant" },
      { id: "second/end", label: "Return the can upright" },
    ],
    checks: ["Check the rose stays over each stem and the can is upright for the walk."],
  };
}
