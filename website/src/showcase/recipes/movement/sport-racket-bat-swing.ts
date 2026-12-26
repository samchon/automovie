import { AutoMovieArchetypeBall, AutoMovieArchetypeRacket } from "@automovie/archetypes";
import { AutoMovieMotionSport, AutoMovieMotionStrike } from "@automovie/motions";

import { FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { ballContact } from "./ballContact";
import { point } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "player", x: 0, z: 0, facing: 0 }],
    props: [
      { model: AutoMovieArchetypeRacket.create({
          ...AutoMovieArchetypeRacket.REFERENCE.tennis, kind: "tennis", id: "racket", thickness: 0.024, handleLength: 0.185,
        }, seed), start: place(-0.42, 0.98, 0.16) },
      { model: AutoMovieArchetypeBall.create({ id: "ball", kind: "tennis" }, seed), start: place(-0.45, 1.24, 4.7) },
    ],
    statements: [
      stand("player"),
      AutoMovieMotionStrike.send({
        id: "feed", from: START, thing: frame("ball", "grip"),
        leaves: { type: "place", target: point(-0.81, 1.38, 0.58), arrives: mark("drive/contact") },
      }),
      AutoMovieMotionSport.implementHit({
        ...FREE, id: "drive", from: START, goes: null, holds: null, raises: [], returns: [],
        grips: [{ a: frame("racket", "grip"), b: frame("player", "rightPalm") }],
        end: frame("racket", "face"), target: ballContact("behind"), struck: frame("ball", "grip"),
        between: { a: { bodies: ["racket"] }, b: { bodies: ["ball"] } }, law: { type: "solid" },
        windup: { type: "place", turn: { x: -0.26, y: -0.12, z: -0.87 } },
        preparation: 0.61, delivery: 0.34, finish: 0.48,
        leaves: { type: "place", target: point(0.35, 1.15, 4.5), arrives: 0.55 },
      }),
    ],
    end: mark("drive/arrival", 0.15),
    events: [
      { id: "drive/turn", label: "Racket drawn back" },
      { id: "drive/contact", label: "Ball on the strings" },
      { id: "drive/finish", label: "Follow through" },
      { id: "drive/arrival", label: "Ball down court" },
    ],
    checks: ["Inspect wrist clearance and the racket face at impact.", "Check the outgoing flight leaves the central string bed."],
    camera: { eye: { x: -4.1, y: 1.35, z: 2 }, target: { x: -0.22, y: 1.03, z: 1.15 } },
  };
}
