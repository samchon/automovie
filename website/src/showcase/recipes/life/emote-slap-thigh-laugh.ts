import { AutoMovieMotionExpression, AutoMovieMotionPosture, AutoMovieMotionTouch } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, pivot } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  const palm = frame(body, "rightPalm");
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionExpression.show({
        id: "laugh", body, from: START, face: "joy-grin", intensity: 1,
        rises: 0.36, holds: 1.35, falls: 0.74,
      }),
      AutoMovieMotionPosture.layOver({
        id: "chuckle", from: mark("laugh/shown"), lasts: 1.5, ramp: 0.28,
        on: [{ type: "coordinate", coordinate: { body, of: "chest", axis: "flexion" }, factor: -5 }],
        law: { type: "wave", period: 0.5, sines: [{ amplitude: 1, phase: 0 }] },
      }),
      AutoMovieMotionTouch.touch({
        id: "slap", from: mark("laugh/shown"), arrives: 0.42, lasts: 0.17, stance: FREE,
        ends: [{
          type: "rests", shape: null, strokes: null,
          touch: { a: frame(body, "rightThighFront"), b: palm, hold: pivot },
          returns: { end: palm, target: { type: "held", frame: palm, at: START }, arrives: 0.54, stance: FREE },
        }],
      }),
    ],
    end: mark("laugh/end", 0.32),
    events: [
      { id: "laugh/shown", label: "Grin" },
      { id: "slap/contact", label: "Palm hits thigh" },
      { id: "slap/leaves", label: "Palm rebounds" },
      { id: "laugh/gone", label: "Composure" },
    ],
    checks: [
      "Check the palm lands on the front of the right thigh.",
      "Compare the chest pulses with the quick rebound.",
    ],
    camera: { eye: { x: -1.4, y: 1.47, z: 2.29 }, target: { x: 0, y: 1.17, z: 0 } },
  };
}
