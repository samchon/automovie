import { AutoMovieArchetypeBag } from "@automovie/archetypes";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { grasp } from "../../catalog/grasp";
import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, offset, reach, rest, walkWith } from "./handling";
import { satin } from "./satin";

export function recipe(seed: number): ISceneRecipe {
  const start = offset(FLOOR, -0.42, 0, 0.08, 90);
  const radius = 0.014;
  return {
    actors: [{ id: "commuter", x: 0, z: 0, facing: 0 }],
    props: satin([{
      model: AutoMovieArchetypeBag.create({
        ...AutoMovieArchetypeBag.REFERENCE.briefcase, id: "bag", kind: "briefcase", handleDiameter: 2 * radius,
      }, seed),
      start: { in: start, place: place(0, 0, 0).place },
    }]),
    statements: [
      stand("commuter", mark("lift/end")),
      AutoMovieMotionHandling.pickUp({
        id: "lift", from: START, support: rest("bag", start),
        grip: grip("commuter", "right", frame("bag", "grip"), radius),
        closes: grasp("commuter", "bag"), arrives: 0.87, loads: 0.26, holds: null,
        carry: reach(frame("bag", "grip"), offset(frame("commuter"), -0.36, -0.16, 0.04), 0.67),
        stays: null, stance: FREE,
      }),
      walkWith("commuter", ["bag"], mark("lift/end"), 1.35),
    ],
    end: mark("walk/settled", 0.3),
    events: [
      { id: "lift/lifts", label: "Take the handle" },
      { id: "walk/land2", label: "Bag alongside the knee" },
      { id: "walk/settled", label: "Stop with the bag" },
    ],
    checks: ["Compare the handle with the palm.", "Inspect the passing knee for contact with the case."],
  };
}
