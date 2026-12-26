import { AutoMovieArchetypeShoppingTrolley } from "@automovie/archetypes";

import { type ISceneRecipe, mark, place, stand } from "../../catalog/stage";
import { pushCart } from "./cart";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const trolley = AutoMovieArchetypeShoppingTrolley.REFERENCE;
  return {
    actors: [{ id: "porter", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeShoppingTrolley.create({ ...trolley, id: "cart" }, seed),
      start: place(0, 0, 0.85),
    }]),
    statements: [
      stand("porter", mark("walk/begin")),
      ...pushCart(["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"], trolley.gripDiameter, 0),
    ],
    end: mark("walk/settled", 0.3),
    events: [
      { id: "left/contact", label: "Hands on the bar" },
      { id: "walk/land1", label: "First step down the aisle" },
      { id: "walk/settled", label: "Park the trolley" },
    ],
    camera: { eye: { x: -3.3, y: 1.5, z: 2.7 }, target: { x: 0, y: 0.86, z: 1.2 } },
    checks: ["Watch each caster roll and the bar stay level under both hands."],
  };
}
