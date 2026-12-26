import { AutoMovieArchetypeWatch } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionContact, AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, times } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      {
        model: AutoMovieArchetypeWatch.create({
          id: "watch", wristDiameter: 0.063, wristDepth: 0.048, thickness: 0.002,
          strapWidth: 0.018, minuteLength: 0.013,
        }, seed),
      },
    ],
    statements: [
      stand(body),
      AutoMovieMotionContact.rest({
        id: "strap", from: START, a: frame(body, "leftWrist"), b: frame("watch", "wear"),
        stance: FREE, lasts: null,
      }),
      AutoMovieMotionSign.give({
        id: "check", body, from: mark("start", 0.3), side: "right", sign: "tapWatch",
        times: times(0.65, 0.83, 0.7, 2, 0.32),
      }),
      AutoMovieMotionAttention.eyes({
        id: "time", body, from: mark("check/begin"), toward: frame("watch", "face"),
        arrives: 0.57, lasts: mark("check/leaves"),
      }),
    ],
    end: mark("check/end", 0.32),
    events: [
      { id: "time/arrival", label: "Read the dial" },
      { id: "check/shown", label: "Tap the wrist" },
      { id: "check/leaves", label: "Lower both arms" },
    ],
    checks: [
      "Check that the watch follows the left wrist.",
      "Compare the gaze and the tapping fingertip against the dial.",
    ],
    camera: { eye: { x: 0.95, y: 1.53, z: 1.68 }, target: { x: 0, y: 1.31, z: 0.11 } },
  };
}
