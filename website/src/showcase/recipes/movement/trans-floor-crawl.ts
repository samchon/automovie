import { AutoMovieMotionFloor, AutoMovieMotionLegs } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const begin = mark("down/fours", 0.36);
  return {
    actors: [{ id: "mover", x: 0, y: MAT_HEIGHT, z: -0.54, facing: 0 }],
    props: [mat(seed, 0, 0, 3.3)],
    statements: [
      AutoMovieMotionFloor.down({
        id: "down", from: START, body: "mover", onto: "fours", until: begin,
        ground: { type: "offset", from: MAT, by: place(0, 0, -0.54).place },
      }),
      AutoMovieMotionLegs.go({
        id: "crawl", body: "mover", trunk: frame("mover"), from: begin,
        feet: { leftPalm: 0, rightKnee: 0, rightPalm: 0.5, leftKnee: 0.5 },
        stride: { z: 0.32 }, period: 1.32, duty: 0.64, passes: 3, lift: 0.05, sinks: 0.02,
      }),
      { type: "instant", id: "exchange", bounds: [{ after: begin, least: 1.98, most: 1.98 }] },
    ],
    end: mark("crawl/end", 0.25),
    events: [
      { id: "down/fours", label: "Hands and knees" },
      { id: "crawl/begin", label: "First diagonal" },
      { id: "exchange", label: "Opposite support" },
      { id: "crawl/end", label: "Finish on all fours" },
    ],
    checks: ["Inspect opposite palm and knee contacts through all three cycles.", "Watch toe clearance and contact overlap at each transfer."],
    camera: { eye: { x: 3.1, y: 1.12, z: 1.25 }, target: { x: 0, y: 0.78, z: 0 } },
  };
}
