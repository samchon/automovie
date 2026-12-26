import { AutoMovieArchetypeViolin, AutoMovieArchetypeViolinBow } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionReach } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { point, take, voice } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  const fixed = { type: "held", value: 0 } as const;
  return {
    actors: [{ id: "player", x: 0, z: 0, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeViolin.create({ id: "violin", ...AutoMovieArchetypeViolin.REFERENCE }, seed),
        start: place(0.22, 1.43, 0.26, -38),
      },
      {
        model: AutoMovieArchetypeViolinBow.create({ id: "bow", ...AutoMovieArchetypeViolinBow.REFERENCE }),
        start: place(-0.09, 1.52, 0.5, 52),
      },
    ],
    statements: [
      stand("player"),
      take("player", "right", "bow"),
      take("player", "left", "violin", "neck"),
      AutoMovieMotionReach.bring({
        id: "raise", from: START, arrives: 0.58, stays: null, stance: FREE,
        end: frame("violin"), target: point(0.22, 1.43, 0.26),
      }),
      AutoMovieMotionHandling.play({
        id: "stops", from: mark("raise/arrival"), supports: [], stance: FREE,
        voices: [
          voice("fingers", frame("player", "leftIndexPad"), "violin",
            ["string2Stop2", 0.26, 0.59], ["string2Stop3", 0.22, 0.45], ["string2Stop1", 0.21, 0.57]),
        ],
      }),
      AutoMovieMotionContact.slide({
        id: "stroke", from: mark("raise/arrival"), arrives: 0.3, lasts: 2.1, stance: FREE,
        a: frame("bow", "hairFrog"), b: frame("violin", "string2Bow"),
        hold: { x: { type: "open" }, y: fixed, z: fixed },
        way: {
          attitude: { type: "free" }, pace: { type: "eased" },
          points: [
            { place: { x: 0.14, y: 0, z: 0 } },
            { place: { x: 0.48, y: 0, z: 0 }, corner: true },
            { place: { x: 0.19, y: 0, z: 0 }, corner: true },
            { place: { x: 0.4, y: 0, z: 0 } },
          ],
        },
      }),
    ],
    end: mark("stroke/end", 0.3),
    events: [
      { id: "raise/arrival", label: "Instrument at the shoulder" },
      { id: "stroke/contact", label: "Bow meets the string" },
      { id: "stops/way/fingers/contact1", label: "Change finger position" },
      { id: "stroke/end", label: "Final stroke" },
    ],
    checks: ["Watch the hair touch the same string through reversals.", "Check the left hand stops while the right hand travels."],
    camera: { eye: { x: -1.18, y: 1.65, z: 2 }, target: { x: 0.14, y: 1.2, z: 0.2 } },
  };
}
