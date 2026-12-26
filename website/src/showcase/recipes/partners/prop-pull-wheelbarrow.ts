import { AutoMovieArchetypeWheelbarrow } from "@automovie/archetypes";

import { type ISceneRecipe, mark, place, stand } from "../../catalog/stage";
import { pushCart } from "./cart";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const barrow = AutoMovieArchetypeWheelbarrow.REFERENCE;
  return {
    actors: [{ id: "porter", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeWheelbarrow.create({ ...barrow, id: "cart" }, seed),
      start: place(0, 0, 1),
    }]),
    statements: [
      stand("porter", mark("walk/begin")),
      ...pushCart(["wheelSpin"], barrow.gripDiameter, 0.18),
    ],
    end: mark("lower/arrival", 0.42),
    events: [
      { id: "raise/arrival", label: "Lift both legs clear of the ground" },
      { id: "walk/land2", label: "Balance over the wheel" },
      { id: "lower/arrival", label: "Set both legs down" },
    ],
    camera: { eye: { x: 3.6, y: 1.2, z: 2.5 }, target: { x: 0, y: 0.78, z: 1.2 } },
    checks: ["Watch the support legs come up before the feet move and land after the wheel stops."],
  };
}
