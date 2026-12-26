import { AutoMovieArchetypeComb, AutoMovieArchetypeCompactMirror } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { carry } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const teeth = frame("comb", "face");
  const head = frame(body, "head");
  return {
    actors: [actor],
    props: [
      { model: AutoMovieArchetypeComb.create({ id: "comb", ...AutoMovieArchetypeComb.REFERENCE }, seed) },
      {
        model: AutoMovieArchetypeCompactMirror.create({
          id: "mirror", kind: "handMirror", ...AutoMovieArchetypeCompactMirror.REFERENCE.handMirror,
        }, seed),
      },
    ],
    statements: [
      stand(body),
      carry("mirror", "left"),
      carry("comb"),
      AutoMovieMotionReach.bring({
        id: "mirrorUp", from: START, end: frame("mirror", "face"), target: {
          type: "offset", from: { type: "world" },
          by: { position: { x: 0.18, y: 1.52, z: 0.45 }, rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
        },
        arrives: 0.91, stays: null, stance: FREE,
      }),
      AutoMovieMotionAttention.attend({
        id: "look", from: START, body, toward: frame("mirror", "face"), arrives: 0.68, follows: 0.33, lasts: null,
      }),
      AutoMovieMotionReach.through({
        id: "combHair", from: mark("mirrorUp/arrival"),
        targets: [
          { end: teeth, target: offset(head, -0.06, 0.19, 0.07), arrives: 0.84, hold: pivot, stance: FREE },
          { end: teeth, target: offset(head, -0.085, 0.14, -0.06), arrives: 0.62, hold: pivot, stance: FREE },
          { end: teeth, target: offset(head, -0.16, 0.22, 0), arrives: 0.43, hold: pivot, stance: FREE },
          { end: teeth, target: offset(head, -0.07, 0.18, 0.07), arrives: 0.46, hold: pivot, stance: FREE },
          { end: teeth, target: offset(head, -0.092, 0.12, -0.067), arrives: 0.65, hold: pivot, stance: FREE },
        ],
      }),
    ],
    end: mark("combHair/end", 0.32),
    events: [
      { id: "mirrorUp/arrival", label: "Raise mirror" },
      { id: "combHair/arrival0", label: "At the hairline" },
      { id: "combHair/arrival2", label: "Lift clear" },
      { id: "combHair/end", label: "Second pass" },
    ],
    checks: [
      "Trace the comb from the hairline toward the back of the head.",
      "Check the mirror and the gaze during both strokes.",
    ],
    camera: { eye: { x: -1.32, y: 1.7, z: 1.2 }, target: { x: 0, y: 1.45, z: 0.1 } },
  };
}
