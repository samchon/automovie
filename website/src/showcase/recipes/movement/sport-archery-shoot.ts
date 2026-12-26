import { AutoMovieArchetypeBow, AutoMovieArchetypeProjectile, AutoMovieArchetypeTarget } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionShooting } from "@automovie/motions";

import { FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { point, take } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "archer", x: 0, z: 0, facing: 0 }],
    props: [
      { model: AutoMovieArchetypeBow.create({ id: "bow", kind: "recurve", ...AutoMovieArchetypeBow.REFERENCE.recurve }, seed),
        start: place(0, 1.4, 0.52, 180) },
      { model: AutoMovieArchetypeProjectile.create({
          id: "arrow", kind: "arrow", ...AutoMovieArchetypeProjectile.REFERENCE.arrow,
        }, seed), start: place(0, 1.41, 0.32) },
      { model: AutoMovieArchetypeTarget.create({ id: "target", kind: "archery", ...AutoMovieArchetypeTarget.REFERENCE.archery }, seed),
        start: place(0, 0, 6.4, 180), fixed: true },
    ],
    statements: [
      stand("archer"),
      take("archer", "left", "bow"),
      AutoMovieMotionContact.rest({
        id: "nock", from: START, lasts: mark("shot/launch"), stance: FREE,
        a: frame("bow", "nock"), b: frame("arrow", "nock"),
      }),
      AutoMovieMotionShooting.drawBow({
        id: "draw", from: START, meets: 0.56, pulls: 1.18, stance: FREE,
        draws: [{ a: frame("archer", "rightIndexPad"), b: frame("bow", "nock") }],
        anchors: [{ type: "placed", end: frame("archer", "rightIndexProximal"), target: frame("archer", "rightCheek") }],
        raises: [{ end: frame("bow", "grip"), target: point(0.04, 1.44, 0.64), arrives: 1.18, stance: FREE }],
        aims: [{ frame: frame("archer", "head"), axis: { x: 0, y: 0, z: 1 }, toward: frame("target", "face"),
          within: 4, arrives: 0.78 }],
        lasts: 1.13, holds: mark("shot/break"),
      }),
      AutoMovieMotionShooting.shoot({
        id: "shot", from: mark("draw/drawn"), breaks: 0.71, lock: 0.07, trigger: null, keeps: [],
        drives: [{ coordinate: { body: "bow", of: "string" }, value: 0 }],
        shots: [{
          grip: null, thing: frame("arrow", "tip"),
          leaves: { type: "place", target: frame("target", "face"), arrives: 0.34 },
        }],
        recovers: [{ end: frame("archer", "rightPalm"), target: point(-0.27, 1.4, -0.11), arrives: 0.43, stance: FREE }],
        kicks: [], springs: [], stance: FREE,
      }),
    ],
    end: mark("shot/end", 0.35),
    events: [
      { id: "draw/contact", label: "Take the string" },
      { id: "draw/drawn", label: "Anchor at cheek" },
      { id: "shot/break", label: "Release" },
      { id: "shot/launch", label: "Arrow leaves" },
      { id: "shot/end", label: "Drawing hand clears" },
    ],
    checks: ["Watch the drawing hand and the nock meet.", "Follow the arrow tip toward the target through release."],
    camera: { eye: { x: -4.4, y: 1.45, z: 0.74 }, target: { x: 0, y: 1.2, z: 0.88 } },
  };
}
