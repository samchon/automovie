import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieMotionExchange } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { grip, level, point, withdraw } from "./handling";
import { pair, sideView } from "./social";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: pair(1.05),
    props: [{
      model: AutoMovieArchetypeBox.create({
        id: "parcel", width: 0.29, height: 0.2, depth: AutoMovieArchetypeBox.REFERENCE.depth, mass: 0.52, sideHandles: true,
      }, seed),
      start: place(-0.04, 0.89, -0.23),
    }],
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionExchange.handOver({
        id: "pass", from: START, grip: grip("host", "right", frame("parcel", "rightGrip")),
        offers: level("parcel", point(0, 1.02, 0), 0.88), dwell: 0.34, receives: FREE,
        answer: {
          type: "takes", grip: grip("guest", "right", frame("parcel", "leftGrip")),
          closes: null, opens: null, holds: null,
        },
        returns: [withdraw("host", "right"), level("parcel", point(0.1, 0.93, 0.2), 0.57)],
        bearings: [], balanced: [],
      }),
    ],
    end: mark("pass/end", 0.36), camera: sideView,
    events: [
      { id: "pass/offered", label: "The second hand arrives" },
      { id: "pass/leaves", label: "Transfer the weight" },
      { id: "pass/end", label: "Draw the parcel in" },
    ],
    checks: ["Watch the two grips overlap before the first hand leaves."],
  };
}
