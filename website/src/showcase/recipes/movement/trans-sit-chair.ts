import { AutoMovieMotionSeat, AutoMovieMotionWalk } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { PAN, chair } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const sit = mark("back/settled", 0.2);
  return {
    actors: [{ id: "guest", x: 0, z: 0.34, facing: 0 }],
    props: [chair(seed)],
    statements: [
      AutoMovieMotionWalk.walk({
        id: "back", body: "guest", from: START, until: sit, by: "scene",
        steps: [{ side: "right", z: -0.34 }, { side: "left", z: -0.34 }],
        seconds: 0.6, loads: 0.38, settles: 0.32, shared: 0.28,
        on: AutoMovieMotionWalk.BACK, lifts: 0.05, arms: { swings: 0.1, out: 0.42 },
      }),
      AutoMovieMotionSeat.sit({ id: "sit", body: "guest", on: PAN, from: sit, seconds: 1.6 }),
    ],
    end: mark("sit/end", 0.6),
    events: [
      { id: "back/land1", label: "First step back" },
      { id: "back/settled", label: "Feet together" },
      { id: "sit/lowers", label: "Hips fold back" },
      { id: "sit/sits", label: "Seat takes the weight" },
    ],
    checks: ["Inspect calf clearance at the chair edge.", "Watch both soles as the seat takes the load."],
    camera: { eye: { x: 2.9, y: 1.15, z: 1.5 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
