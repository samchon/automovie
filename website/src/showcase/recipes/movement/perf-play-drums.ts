import { AutoMovieArchetypeDrumKit, AutoMovieArchetypeDrumstick } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionSeat } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { take, voice } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  const play = mark("sit/sits", 0.35);
  const throne = frame("kit", "seat");
  return {
    actors: [{ id: "drummer", x: 0, z: -0.23, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeDrumKit.create({ id: "kit", ...AutoMovieArchetypeDrumKit.REFERENCE }, seed),
        fixed: true, start: place(0, 0, 0),
      },
      ...["leftStick", "rightStick"].map((id) => ({
        model: AutoMovieArchetypeDrumstick.create({ id, ...AutoMovieArchetypeDrumstick.REFERENCE }),
      })),
    ],
    statements: [
      AutoMovieMotionSeat.sit({ id: "sit", from: START, until: play, body: "drummer", on: throne }),
      take("drummer", "left", "leftStick"),
      take("drummer", "right", "rightStick"),
      AutoMovieMotionContact.bear({
        id: "throne", from: play, lasts: null, balanced: [], pose: FREE,
        ends: [{ a: throne, b: frame("drummer", "seat") }],
      }),
      AutoMovieMotionContact.drive({
        id: "kick", from: play, arrives: 0.42, lasts: null, stance: FREE,
        a: frame("kit", "kickPlate"), b: frame("drummer", "rightToePads"),
        coordinate: { body: "kit", of: "kickPedal" }, pace: { type: "eased" },
        values: [
          { when: 0.15, value: 11 }, { when: 0.24, value: 0 },
          { when: 0.62, value: 0 }, { when: 0.14, value: 11 }, { when: 0.24, value: 0 },
        ],
      }),
      AutoMovieMotionHandling.play({
        id: "fill", from: play, supports: [], stance: FREE,
        voices: [
          voice("lead", frame("rightStick", "face"), "kit",
            ["rideCymbal", 0.58, 0.045], ["tomFloor", 0.62, 0.05], ["rideCymbal", 0.65, 0.05]),
          voice("reply", frame("leftStick", "face"), "kit",
            ["snare", 0.92, 0.05], ["tomHigh", 0.54, 0.06], ["snare", 0.6, 0.045]),
          voice("hat", frame("drummer", "leftToePads"), "kit",
            ["hiHatPlate", 0.55, 0.58], ["hiHatPlate", 0.31, 0.68]),
        ],
      }),
    ],
    end: mark("fill/end", 0.4),
    events: [
      { id: "sit/sits", label: "Take the throne" },
      { id: "kick/value0", label: "Kick drum" },
      { id: "fill/way/reply/contact0", label: "Snare" },
      { id: "fill/way/lead/contact1", label: "Floor tom" },
      { id: "fill/way/lead/contact2", label: "Ride cymbal" },
    ],
    checks: ["Inspect both stick tips for rebound between strikes.", "Follow the feet on the kick and hi-hat plates."],
    camera: { eye: { x: -2.3, y: 2.15, z: 1.9 }, target: { x: 0, y: 0.85, z: -0.15 } },
  };
}
