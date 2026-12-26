import { AutoMovieArchetypeLiddedCase } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { bench, grip } from "./handling";
import { satin } from "./satin";
import { look } from "./social";

export function recipe(seed: number): ISceneRecipe {
  const build = AutoMovieArchetypeLiddedCase.BUILD;
  return {
    actors: [{ id: "stagehand", x: 0, z: 0, facing: 0 }],
    props: satin([
      bench(seed),
      {
        model: AutoMovieArchetypeLiddedCase.create({ id: "case", model: "thon60" }, seed),
        start: { in: frame("bench", "top"), place: place(0, 0, 0, 180).place }, fixed: true,
      },
    ]),
    statements: [
      stand("stagehand"),
      ...(["left", "right"] as const).map((side) => {
        const latch = side + "Latch";
        return AutoMovieMotionContact.drive({
          id: latch, from: START, ...grip("stagehand", side, frame("case", latch + "Grip")),
          arrives: 0.64, lasts: 0.17, stance: FREE, coordinate: { body: "case", of: latch },
          values: [{ value: build.latch.turn, when: 0.34 }], pace: { type: "eased" },
        });
      }),
      AutoMovieMotionContact.drive({
        id: "open", from: mark("rightLatch/end"), ...grip("stagehand", "right", frame("case", "lidGrip")),
        arrives: 0.46, lasts: 0.23, stance: FREE, coordinate: { body: "case", of: "lid" },
        values: [{ value: build.opening, when: 0.88 }], pace: { type: "eased" },
      }),
      look("stagehand", frame("case", "inside"), mark("open/value0")),
    ],
    end: mark("open/end", 0.89),
    events: [
      { id: "leftLatch/value0", label: "Release both latches" },
      { id: "open/contact", label: "Take the lid grip" },
      { id: "open/value0", label: "Look inside" },
    ],
    checks: ["Inspect both latches before the hinge turns and check the lid clears the fingers."],
  };
}
