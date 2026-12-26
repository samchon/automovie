import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      {
        model: AutoMovieArchetypeWall.create({ ...AutoMovieArchetypeWall.REFERENCE.full, kind: "full", id: "wall" }, seed),
        fixed: true, start: place(0, 0, -0.41),
      },
    ],
    statements: [
      stand(body),
      AutoMovieMotionContact.rest({
        id: "lean", from: START, arrives: 1.38, lasts: 2.45, stance: FREE,
        a: offset(frame("wall", "face"), 0, 0, 0.1), b: frame(body, "upperBack"), hold: pivot,
      }),
      AutoMovieMotionPosture.show({
        id: "relax", from: mark("lean/contact"), arrives: 0.58, lasts: mark("lean/end"),
        bends: [{ coordinate: { body, of: "rightLowerLeg", axis: "flexion" }, value: 21 }],
      }),
    ],
    end: mark("lean/end", 0.01),
    events: [
      { id: "lean/contact", label: "Back meets wall" },
      { id: "relax/arrival", label: "Knee softens" },
      { id: "lean/end", label: "Rest against wall" },
    ],
    checks: [
      "Inspect the upper back against the wall in profile.",
      "Check the right knee and both soles as the actor settles.",
    ],
    camera: { eye: { x: 2.27, y: 1.19, z: 1.86 }, target: { x: 0, y: 0.94, z: -0.1 } },
  };
}
