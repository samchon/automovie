import { AutoMovieArchetypeFireExtinguisher } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { grip, point } from "./handling";
import { satin } from "./satin";
import { hold, stroke } from "./tools";

export function recipe(_seed: number): ISceneRecipe {
  const pinPull = 0.04;
  return {
    actors: [{ id: "performer", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeFireExtinguisher.create({ id: "unit", kind: "lb5", head: { pinPull } }),
    }]),
    statements: [
      stand("performer"), hold("performer", "left", frame("unit", "grip")),
      AutoMovieMotionContact.drive({
        id: "pull", from: START, ...grip("performer", "right", frame("unit", "ring")),
        arrives: 0.5, lasts: 0.15, stance: FREE, coordinate: { body: "unit", of: "pin" },
        pace: { type: "eased" }, values: [{ value: pinPull, when: 0.38 }],
      }),
      AutoMovieMotionContact.press({
        id: "press", from: mark("pull/end"), end: frame("performer", "rightPalm"),
        sites: [{ on: frame("unit", "leverTip"), when: 0.54, lasts: 3.7 }], force: null, clear: 0.04,
      }),
      stroke(frame("unit", "nozzle"), point(-0.25, 0.93, 0.54), [point(0.28, 0.88, 0.53)],
        2, 1.4, mark("press/contact0")),
    ],
    end: mark("press/end", 0.4),
    events: [
      { id: "pull/value0", label: "Draw the ring" },
      { id: "press/contact0", label: "Reach the lever" },
      { id: "work/done", label: "Complete the second sweep" },
    ],
    checks: ["Watch for a clear hand change between ring and lever during this prop rehearsal."],
  };
}
