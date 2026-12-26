import { AutoMovieArchetypeCane } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FLOOR, FREE, START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(seed: number): ISceneRecipe {
  const plant = (id: string, z: number, from: string, arrives: string, to: string | null) =>
    AutoMovieMotionContact.bear({
      id, from: mark(from), arrives: mark(arrives), lasts: to === null ? null : mark(to), pose: FREE, balanced: [],
      ends: [{
        a: { type: "offset", from: FLOOR, by: place(-0.32, 0, z).place }, b: frame("cane", "tip"),
        begin: { over: 0, clear: 0.045 },
      }],
    });
  return {
    actors: [{ id: "walker", x: 0, z: -0.7, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeCane.create({ ...AutoMovieArchetypeCane.REFERENCE, id: "cane", height: 0.88 }, seed),
      start: place(-0.32, 0, -0.56),
    }],
    statements: [
      walk("walker", {
        seconds: 0.78, shared: 0.34, arms: null,
        steps: [
          { side: "left", z: 0.31 }, { side: "right", z: 0.73 },
          { side: "left", z: 1.16 }, { side: "right", z: 1.16 },
        ],
      }),
      AutoMovieMotionContact.bear({
        id: "handle", from: START, pose: FREE, balanced: [], lasts: null,
        ends: [{ a: frame("cane", "grip"), b: frame("walker", "rightPalm") }],
      }),
      AutoMovieMotionContact.bear({
        id: "support", from: START, lasts: mark("walkerWalk/off1"), pose: FREE, balanced: [],
        ends: [{ a: { type: "offset", from: FLOOR, by: place(-0.32, 0, -0.56).place }, b: frame("cane", "tip") }],
      }),
      plant("first", -0.25, "walkerWalk/off1", "walkerWalk/land1", "walkerWalk/off3"),
      plant("second", 0.62, "walkerWalk/off3", "walkerWalk/land3", null),
    ],
    end: mark("walkerWalk/settled", 0.4),
    events: [
      { id: "first/contact", label: "Left foot and cane down" },
      { id: "walkerWalk/mid2", label: "Step past the cane" },
      { id: "second/contact", label: "Replant the tip" },
      { id: "walkerWalk/settled", label: "Three supports" },
    ],
    checks: ["Watch the cane move with the opposite foot.", "Trace the tip against the floor during each support."],
  };
}
