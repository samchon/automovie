import { AutoMovieArchetypeBall, AutoMovieArchetypeBasketballHoop } from "@automovie/archetypes";
import { AutoMovieMotionJump, AutoMovieMotionPosture, AutoMovieMotionThrowing } from "@automovie/motions";

import { FREE, START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { ballContact } from "./ballContact";
import { point } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "shooter", x: 0, z: 0, facing: 0 }],
    props: [
      { model: AutoMovieArchetypeBall.create({ id: "ball", kind: "basketball" }, seed),
        start: place(0, 1.03, 0.38) },
      { model: AutoMovieArchetypeBasketballHoop.create({
          id: "hoop", ...AutoMovieArchetypeBasketballHoop.REFERENCE,
        }, seed), start: place(0, 0, 4.3, 180), fixed: true },
    ],
    statements: [
      AutoMovieMotionJump.jump({
        id: "rise", from: START, body: "shooter", still: 0.45, sinks: 0.56, pushes: 0.28, flight: 0.5,
        low: { hips: { y: -0.23, z: -0.1 }, chest: { z: 0.09 } },
        absorbed: { hips: { y: -0.19, z: -0.09 }, chest: { z: 0.06 } },
      }),
      AutoMovieMotionThrowing.throwObject({
        ...FREE, id: "shot", from: START, thrown: frame("ball", "grip"),
        grips: [{ a: frame("shooter", "rightPalm"), b: ballContact("below") }],
        guides: [{ a: frame("shooter", "leftPalm"), b: ballContact("left"), lets: mark("rise/takeoff") }],
        preparation: mark("rise/low"), delivery: mark("rise/air"), finish: 0.23,
        windup: { type: "place", release: point(-0.12, 2.38, 0.38), turn: { y: -1.23, z: -0.05 } },
        leaves: { type: "place", target: frame("hoop", "rimMouth"), arrives: 0.95 },
        goes: null, opens: null, returns: [],
      }),
      AutoMovieMotionPosture.show({
        id: "follow", from: mark("shot/release"), arrives: 0.12, lasts: 0.32,
        bends: [{ coordinate: { body: "shooter", of: "rightHand", axis: "flexion" }, value: 54 }],
      }),
    ],
    end: mark("shot/arrival", 0.36),
    events: [
      { id: "rise/low", label: "Gather" },
      { id: "rise/takeoff", label: "Guide hand leaves" },
      { id: "shot/release", label: "Release at the apex" },
      { id: "rise/land", label: "Land" },
      { id: "shot/arrival", label: "Rim crossing" },
    ],
    checks: ["Watch the guide hand release first.", "Trace the ball through the rim and inspect the landing."],
    camera: { eye: { x: 6, y: 1.73, z: 1.3 }, target: { x: 0, y: 1.85, z: 2.12 } },
  };
}
