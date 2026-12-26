import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import { AutoMovieMotionPassage } from "@automovie/motions";

import { type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { offset } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const spacing = 0.28;
  const ladder = AutoMovieArchetypeLadder.REFERENCE.fixed;
  const end = (part: string, rung: number, x: number, phase: number): AutoMovieMotionPassage.ISteps.IEnd => ({
    id: part, phase, hangs: true, limb: null,
    contacts: [{
      a: offset(frame("ladder", "rung" + rung), x, ladder.rungDiameter / 2, 0),
      b: frame("climber", part), from: 0.2, to: 1,
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }],
  });
  return {
    actors: [{ id: "climber", x: 0, z: 0.31, facing: 180 }],
    props: satin([{
      model: AutoMovieArchetypeLadder.create({ id: "ladder", kind: "fixed", ...ladder, spacing }, seed),
      start: place(0, 0, 0), fixed: true,
    }]),
    statements: [
      AutoMovieMotionPassage.steps({
        id: "climb", from: START, count: 2, period: { least: 2.2, most: 2.2 },
        shift: { in: frame("ladder"), by: place(0, spacing, 0).place },
        ends: [
          end("leftPalm", 5, -0.13, 0), end("rightSole", 1, 0.09, 0.25),
          end("rightPalm", 6, 0.13, 0.5), end("leftSole", 2, -0.09, 0.75),
        ],
        beside: [], carrier: null, balanced: ["climber"],
      }),
    ],
    end: mark("climb/end"),
    camera: { eye: { x: -2.7, y: 1.64, z: 2.4 }, target: { x: 0, y: 1.22, z: 0 } },
    events: [
      { id: "climb/begin", label: "Reach for the first handhold" },
      { id: "climb/end", label: "Finish the second climbing cycle" },
    ],
    checks: ["Check the rung under each sole and the order of the four contacts."],
  };
}
