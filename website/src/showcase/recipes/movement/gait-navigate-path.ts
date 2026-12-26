import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieMotionReach } from "@automovie/motions";

import { START, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "clerk", x: 0, z: -1.74, facing: 0 }],
    props: [
      { model: AutoMovieArchetypeSeat.create({ kind: "office", mass: 15, id: "near" }, seed),
        fixed: true, start: place(-0.23, 0, -0.58, 90) },
      { model: AutoMovieArchetypeSeat.create({ kind: "office", mass: 15, id: "far" }, seed),
        fixed: true, start: place(0.65, 0, 0.91, -90) },
    ],
    statements: [
      walk("clerk", {
        seconds: 0.58, arms: { swings: 0.25, out: 0.43 },
        steps: [
          { side: "left", x: 0.21, z: 0.43, turn: 27 },
          { side: "right", x: 0.54, z: 0.91, turn: 11 },
          { side: "left", x: 0.58, z: 1.42 },
          { side: "right", x: 0.32, z: 1.97, turn: -26 },
          { side: "left", x: -0.07, z: 2.47, turn: -30 },
          { side: "right", x: -0.35, z: 2.98, turn: -14 },
          { side: "left", x: -0.36, z: 3.49 },
          { side: "right", x: -0.36, z: 3.49 },
        ],
      }),
      AutoMovieMotionReach.apart({
        id: "pass", from: START, lasts: null, margin: 0.05,
        a: { bodies: ["clerk"] }, b: { bodies: ["near", "far"] },
      }),
    ],
    end: mark("clerkWalk/settled", 0.4),
    events: [
      { id: "clerkWalk/off1", label: "Step away" },
      { id: "clerkWalk/land2", label: "Right foot lands" },
      { id: "clerkWalk/mid3", label: "Left foot passes" },
      { id: "clerkWalk/settled", label: "Weight centred" },
    ],
    checks: ["Check both elbows against the chair backs.", "Inspect shoulder clearance through the change of direction."],
    camera: { eye: { x: 4.2, y: 3.2, z: 1.55 }, target: { x: 0, y: 0.8, z: 0 } },
  };
}
