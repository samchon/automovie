import { AutoMovieMotionSeat } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { PAN, chair } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const rise = mark("sit/sits", 0.85);
  return {
    actors: [{ id: "guest", x: 0, z: 0, facing: 0 }],
    props: [chair(seed)],
    statements: [
      AutoMovieMotionSeat.sit({ id: "sit", body: "guest", on: PAN, from: START, until: rise }),
      AutoMovieMotionSeat.rise({ id: "rise", body: "guest", on: PAN, from: rise, seconds: 1.65 }),
    ],
    end: mark("rise/end", 0.55),
    events: [
      { id: "sit/sits", label: "Seated pause" },
      { id: "rise/gathers", label: "Chest over the feet" },
      { id: "rise/rises", label: "Seat clears" },
      { id: "rise/stands", label: "Standing balance" },
    ],
    checks: ["Check that the trunk moves forward before the hips rise.", "Inspect heel contact through extension."],
    camera: { eye: { x: -3.1, y: 1.3, z: 1.1 }, target: { x: 0, y: 0.9, z: -0.1 } },
  };
}
