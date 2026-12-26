import { AutoMovieArchetypeMicrophone } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionSignal } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { pulse } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "singer", x: 0, z: 0, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeMicrophone.create({
          id: "stand", kind: "straightStand", lower: 0.025, upper: 0.019, overlap: 0.08,
          baseHeight: 0.03, clip: 0.04, clipWidth: 0.03,
        }, seed),
        fixed: true, start: { ...place(0, 0, 0.34, 180), values: [{ of: "height", value: 0.65 }] },
      },
      {
        model: AutoMovieArchetypeMicrophone.create({ id: "mic", kind: "handheld" }, seed),
        start: place(0, 1.56, 0.4, 90),
      },
    ],
    statements: [
      stand("singer"),
      AutoMovieMotionContact.bear({
        id: "clip", from: START, pose: FREE, lasts: null, balanced: [],
        ends: [{ a: frame("stand", "mount"), b: frame("mic", "grip") }],
      }),
      AutoMovieMotionContact.rest({
        id: "grip", from: START, arrives: 0.68, lasts: null, stance: FREE,
        a: { type: "offset", from: frame("mic", "grip"), by: place(0.04, 0, 0).place },
        b: frame("singer", "rightPalm"),
      }),
      AutoMovieMotionSignal.speak({
        id: "phrase", from: mark("grip/contact"), body: "singer", change: 0.095,
        owns: [{ of: "jawOpen", value: 0 }],
        shapes: {
          open: [{ of: "jawOpen", value: 0.55 }],
          round: [{ of: "jawOpen", value: 0.28 }, { of: "mouthFunnel", value: 0.68 }],
          closed: [{ of: "mouthClose", value: 0.72 }],
        },
        cues: [
          { shape: "closed", begin: 0.16, end: 0.28 },
          { shape: "open", begin: 0.28, end: 1.15 },
          { shape: "round", begin: 1.15, end: 1.68 },
          { shape: "open", begin: 1.94, end: 2.71 },
          { shape: "closed", begin: 2.71, end: 2.96 },
        ],
      }),
      pulse("singer", mark("grip/contact"), 1.5, 2),
    ],
    end: mark("phrase/end", 0.3),
    events: [
      { id: "grip/contact", label: "Take the microphone" },
      { id: "phrase/begin", label: "First breath" },
      { id: "pulse/end", label: "Last sway" },
      { id: "phrase/end", label: "Lips at rest" },
    ],
    checks: ["Inspect the mouth shapes and distance to the grille.", "Watch the clip and hand share the handle."],
    camera: { eye: { x: -1.6, y: 1.55, z: 1.7 }, target: { x: 0, y: 1.32, z: 0.12 } },
  };
}
