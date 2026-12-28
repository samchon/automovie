import { AutoMovieArchetypeHurdle, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieMotionJump } from "@automovie/motions";

import { type ISceneRecipe, START, mark, place } from "../catalog/stage";

export function jump(): ISceneRecipe {
  return {
    actors: [{ id: "jumper", x: 0, z: -0.54, facing: 0 }],
    props: [{
      model: AutoMovieArchetypePart.model(
        "bar",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeHurdle.part({
            height: 0.2,
            width: 1.15,
            railHeight: 0.06,
            barHeight: 0.04,
            barKg: 0.3,
            massKg: 10,
            footLength: 0.6,
            postThickness: 0.03,
            barDepth: 0.02,
          }),
        ),
      ),
      fixed: true, start: place(0, 0, 0),
    }],
    statements: [
      AutoMovieMotionJump.jump({
        id: "leap", body: "jumper", from: START,
        still: 0.38, sinks: 0.58, pushes: 0.27, flight: 0.56, absorbs: 0.3, stands: 0.5, ahead: 1.16,
        low: { hips: { y: -0.27, z: -0.16 }, chest: { z: 0.1 } },
        absorbed: { hips: { y: -0.25, z: -0.13 }, chest: { z: 0.08 } },
      }),
    ],
    end: mark("leap/stood", 0.45),
    camera: { eye: { x: 3.9, y: 1.15, z: 1 }, target: { x: 0, y: 1.03, z: 0 } },
  };
}
