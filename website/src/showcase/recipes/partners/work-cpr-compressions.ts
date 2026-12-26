import { AutoMovieArchetypeExerciseMat } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionFloor, AutoMovieMotionKneel } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { reverse } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const pad = 0.025;
  const contact = { on: frame("partner", "sternum"), when: 0.26, lasts: 0.18 };
  return {
    actors: [
      { id: "partner", x: 0.55, z: 0, y: pad, facing: 90 },
      { id: "performer", x: -0.36, z: -0.82, facing: 0 },
    ],
    props: satin([{
      model: AutoMovieArchetypeExerciseMat.create({
        id: "mat", length: 2.3, width: 0.85, thickness: pad, mass: 4,
      }, seed),
      fixed: true, start: place(0, 0, 0, 90),
    }]),
    statements: [
      AutoMovieMotionFloor.down({
        id: "lie", from: START, body: "partner", onto: "back", ground: frame("mat", "top"),
      }),
      AutoMovieMotionKneel.kneel({
        id: "kneel", from: START, body: "performer", on: "both", side: "left", leans: 38, braced: false,
        seconds: { step: 0.45, lower: 0.55, settle: 0.48, hold: 5 },
      }),
      AutoMovieMotionContact.hold({
        id: "stack", from: mark("lie/end"), a: frame("performer", "rightHandBack"),
        b: reverse(frame("performer", "leftPalm")), arrives: 0.58, lasts: null, stance: FREE,
      }),
      AutoMovieMotionContact.press({
        id: "press", from: mark("stack/contact"), end: frame("performer", "rightPalm"),
        sites: [{ ...contact, when: 0.46 }, contact, contact, contact, contact, contact],
        clear: 0.035, force: null,
      }),
    ],
    end: mark("press/end", 0.35),
    events: [
      { id: "lie/supine", label: "Partner on the mat" },
      { id: "stack/contact", label: "Stack the hands" },
      { id: "press/contact0", label: "Begin the staged presses" },
      { id: "press/end", label: "Release" },
    ],
    camera: { eye: { x: -2.6, y: 1.95, z: 1.8 }, target: { x: -0.2, y: 0.6, z: -0.3 } },
    checks: ["Check the palm stack and the rhythm of the staged action. This is a performance study."],
  };
}
