import {
  AutoMovieArchetypePart,
  AutoMovieArchetypeScarf,
} from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../catalog/stage";

export function scarfTurn(): ISceneRecipe {
  const posture = (head: number, chest: number, lean: number) => [
    { of: "head", axis: "twist", value: head, rate: 0 },
    { of: "chest", axis: "twist", value: chest, rate: 0 },
    { of: "spine", axis: "abduction", value: lean, rate: 0 },
  ] as const;
  return {
    actors: [{ id: "wearer", x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypePart.model(
        "scarf",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeScarf.part({
            ...AutoMovieArchetypeScarf.REFERENCE.singleLoop,
            sheet: {
              fabric: { bending: 0.00002, warp: 4000, weft: 3000 },
              source: "Authored cloth for the turn.",
            },
          }),
        ),
      ),
    }],
    statements: [
      stand("wearer"),
      AutoMovieMotionContact.hold({
        id: "collar", from: START, lasts: null, stance: FREE,
        a: frame("wearer", "neck"), b: frame("scarf", "wear"), lead: 1,
      }),
      AutoMovieMotionPosture.play({
        id: "turn", body: "wearer", from: START, pace: { type: "keyed" },
        keys: [
          { when: 0, values: posture(0, 0, 0) },
          { when: 0.55, values: posture(-14, -10, -5) },
          { when: 0.45, values: posture(24, 15, 6) },
          { when: 2, values: posture(24, 15, 6) },
        ],
      }),
    ],
    end: mark("turn/end"),
    camera: { eye: { x: 0.7, y: 1.5, z: 2.4 }, target: { x: 0, y: 1.2, z: 0 } },
  };
}
