import { AutoMovieArchetypeControl, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip } from "./handling";
import { satin } from "./satin";
import { look } from "./social";

export function recipe(seed: number): ISceneRecipe {
  const panel = AutoMovieArchetypeWall.REFERENCE.full;
  const dial = frame("selector", "dial");
  return {
    actors: [{ id: "operator", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeWall.create({ id: "panel", kind: "full", ...panel }, seed),
        start: place(0, 0, 0.56 + panel.thickness / 2, 180), fixed: true,
      },
      {
        model: AutoMovieArchetypeControl.create({ id: "selector", kind: "dial", height: 1.18 }, seed),
        start: place(-0.18, 0, 0.56, 180), fixed: true,
      },
    ]),
    statements: [
      stand("operator"), look("operator", dial),
      AutoMovieMotionContact.drive({
        id: "select", from: START, ...grip("operator", "right", dial), arrives: 0.68, lasts: 0.38,
        coordinate: { body: "selector", of: "dial" }, pace: { type: "eased" }, stance: FREE,
        values: [{ value: AutoMovieArchetypeControl.SELECTOR.turn, when: 0.57 }],
      }),
    ],
    end: mark("select/end", 0.29),
    camera: { eye: { x: -1.42, y: 1.6, z: -0.54 }, target: { x: -0.15, y: 1.24, z: 0.41 } },
    events: [
      { id: "select/contact", label: "Take the selector" },
      { id: "select/value0", label: "Turn to the stop" },
    ],
    checks: ["Check the fingers against the panel and the bar at its stop."],
  };
}
