import { AutoMovieArchetypeRowboat } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionSeat } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { grip } from "./handling";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "rower", x: 0, z: -0.34, facing: 180 }],
    props: [{
      model: AutoMovieArchetypeRowboat.create({
        ...AutoMovieArchetypeRowboat.REFERENCE, id: "boat", model: "whitehall17", oars: "fitted",
      }, seed),
      fixed: true, start: place(0, 0, 0),
    }],
    statements: [
      AutoMovieMotionSeat.sit({
        id: "sit", body: "rower", from: START, on: frame("boat", "thwart0"), leans: 12,
      }),
      ...(["left", "right"] as const).map((side) => {
        const hand = side === "left" ? "right" : "left";
        return AutoMovieMotionContact.drive({
          id: side + "Oarlock", from: mark("sit/end"), ...grip("rower", hand, frame("boat", side + "Grip")),
          arrives: 0.45, stance: FREE, lasts: 0.18,
          coordinate: { body: "boat", of: side + "Oarlock" }, pace: { type: "eased" },
          values: [
            { value: -21, when: 0.74 }, { value: -21, when: 0.2 },
            { value: 19, when: 0.83 }, { value: 19, when: 0.21 },
          ],
        });
      }),
      {
        type: "keys", id: "recovery", body: "boat", pace: { type: "eased" },
        keys: [false, true, true, false].map((lifted, index) => ({
          at: mark("leftOarlock/value" + index),
          values: ["left", "right"].flatMap((side) => [
            { of: side + "Oar", value: lifted ? 9 : 0 },
            { of: side + "Feather", value: lifted ? 80 : 0 },
          ]),
        })),
      },
    ],
    end: mark("leftOarlock/end", 0.25),
    camera: { eye: { x: 3.1, y: 3.2, z: -4.4 }, target: { x: 0, y: 0.6, z: 0 } },
    events: [
      { id: "sit/sits", label: "Sit on the rowing thwart" },
      { id: "leftOarlock/value0", label: "Draw the handles in" },
      { id: "leftOarlock/value1", label: "Feather the blades" },
      { id: "leftOarlock/value3", label: "Lower both blades for the catch" },
    ],
    checks: ["Follow both blade tips through the pull, feather and return."],
  };
}
