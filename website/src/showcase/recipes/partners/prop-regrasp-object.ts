import { AutoMovieArchetypeBaseballBat } from "@automovie/archetypes";
import { AutoMovieMotionFingerActs, AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, offset, point, rest } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const start = offset(FLOOR, -0.23, 0, 0.3);
  const right = grip("batter", "right", frame("bat", "primaryGrip"), 0.012);
  const left = grip("batter", "left", frame("bat", "supportGrip"), 0.012);
  return {
    actors: [{ id: "batter", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeBaseballBat.create({ ...AutoMovieArchetypeBaseballBat.REFERENCE, id: "bat" }, seed),
      start: { in: start, place: place(0, 0, 0).place },
    }]),
    statements: [
      stand("batter"),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support: rest("bat", start), grip: right,
        closes: grasp("batter", "bat"), arrives: 1.2, loads: 0.25, holds: mark("swap/end"),
        carry: level("bat", point(0, 0.9, 0.4), 0.9), stays: 0, stance: FREE,
      }),
      AutoMovieMotionFingerActs.regrasp({
        id: "swap", from: mark("lift/end"), arrives: 0.46, stance: FREE,
        move: { type: "changes", from: null, to: left, overlap: 0.28, holds: null, closes: null },
      }),
    ],
    end: mark("swap/end", 0.6),
    events: [
      { id: "lift/end", label: "Bat upright" },
      { id: "swap/regrasped", label: "Left hand joins" },
      { id: "swap/end", label: "Right hand opens" },
    ],
    checks: ["Inspect the two adjacent grip sites and continuity through the hand change."],
  };
}
