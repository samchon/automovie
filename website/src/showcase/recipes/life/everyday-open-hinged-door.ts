import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionWalk } from "@automovie/motions";
import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, pivot } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  const hand = {
    a: frame("door", "push"), b: frame(body, "rightPalm"), hold: pivot,
    pace: { type: "eased" }, stance: FREE,
  } as const;
  return {
    actors: [{ ...actor, z: -0.44 }],
    props: [{
      model: AutoMovieArchetypeDoor.create({
        id: "door", hinge: "right", hardware: "lever", width: 0.88,
        latchTurn: 50, swing: 95,
      }, seed),
      fixed: true, start: place(0, 0, 0),
    }],
    statements: [
      stand(body, mark("press/end")),
      AutoMovieMotionContact.drive({
        ...hand, id: "press", from: START, arrives: 0.76,
        coordinate: { body: "door", of: "latch" },
        values: [{ when: 0, value: 0 }, { when: 0.33, value: 50 }], lasts: 0.15,
      }),
      AutoMovieMotionContact.drive({
        ...hand, id: "push", from: mark("press/end"),
        coordinate: { body: "door", of: "hinge" },
        values: [{ when: 0, value: 0 }, { when: 1.42, value: 88 }], lasts: 0.12,
      }),
      AutoMovieMotionWalk.walk({
        id: "cross", body, from: mark("press/end"), by: "scene",
        steps: [
          { side: "left", z: 0.35 }, { side: "right", z: 0.78 },
          { side: "left", z: 1.23 }, { side: "right", z: 1.67 }, { side: "left", z: 1.67 },
        ],
        seconds: 0.56, still: 0, loads: 0.28, shared: 0.24, settles: 0.38,
        on: AutoMovieMotionWalk.ROLLS, lifts: 0.06, arms: null,
      }),
    ],
    end: mark("cross/settled", 0.4),
    events: [
      { id: "press/contact", label: "Reach the lever" },
      { id: "press/value1", label: "Retract the latch" },
      { id: "push/end", label: "Release the open door" },
      { id: "cross/settled", label: "Clear the threshold" },
    ],
    checks: [
      "Check that the lever turns before the leaf swings.",
      "Follow the right palm around the hinge arc and check the leading foot against the threshold.",
    ],
    camera: { eye: { x: -3.56, y: 1.43, z: -1.45 }, target: { x: 0, y: 1, z: 0.31 } },
  };
}
