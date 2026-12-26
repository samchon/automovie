import { AutoMovieArchetypeElevator } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionContact, AutoMovieMotionStance } from "@automovie/motions";
import { type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ ...actor, x: 0.48, z: 0.53, facing: 180 }],
    props: [
      {
        model: AutoMovieArchetypeElevator.create({ id: "lift", wall: 0.05, leaf: 0.03, mass: 750 }, seed),
        start: place(0, 0, 0), fixed: true,
      },
    ],
    statements: [
      stand(body, mark("call/end")),
      AutoMovieMotionContact.press({
        id: "call", from: START, end: frame(body, "rightIndexPad"), force: null,
        clear: 0.018, hold: pivot, sites: [{ on: frame("lift", "call"), when: 0.8, lasts: 0.26 }],
      }),
      AutoMovieMotionStance.step({
        id: "back", body, from: mark("call/end"), side: "left", to: { z: -0.31 },
        still: 0.14, loads: 0.35, swings: 0.62, bears: 0.37,
      }),
      AutoMovieMotionAttention.attend({
        id: "wait", body, from: mark("back/plants"), toward: offset({ type: "world" }, 0, 2.19, 0),
        arrives: 0.22, follows: 0.38, lasts: 1.68,
      }),
    ],
    end: mark("wait/end", 0.32),
    events: [
      { id: "call/contact0", label: "Call button" },
      { id: "back/plants", label: "Step back" },
      { id: "wait/turned", label: "Look above the doors" },
    ],
    checks: [
      "Inspect the index finger as it finds the call button.",
      "Check the landing of the back step before the upward glance.",
    ],
    camera: { eye: { x: 2.55, y: 1.48, z: 2.8 }, target: { x: 0.12, y: 1.06, z: 0 } },
  };
}
