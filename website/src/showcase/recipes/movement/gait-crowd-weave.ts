import { AutoMovieMotionReach } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(): ISceneRecipe {
  // Each walker yields to their own left.
  const lane = {
    seconds: 0.55, arms: { swings: 0.21, out: 0.4 },
    steps: [
      { side: "left", x: 0.25, z: 0.43, turn: 22 }, { side: "right", x: 0.42, z: 0.94 },
      { side: "left", x: 0.48, z: 1.57 }, { side: "right", x: 0.42, z: 2.16 },
      { side: "left", x: 0.24, z: 2.64, turn: -18 }, { side: "right", z: 3.1 }, { side: "left", z: 3.1 },
    ],
  } as const;
  return {
    actors: [
      { id: "inbound", x: 0, z: -1.55, facing: 0 },
      { id: "outbound", x: 0, z: 1.55, facing: 180 },
    ],
    statements: [
      walk("inbound", lane),
      walk("outbound", lane),
      AutoMovieMotionReach.apart({
        id: "gap", from: START, lasts: null, margin: 0.09,
        a: { bodies: ["inbound"] }, b: { bodies: ["outbound"] },
      }),
    ],
    end: mark("inboundWalk/settled", 0.35),
    events: [
      { id: "inboundWalk/land1", label: "Make room" },
      { id: "outboundWalk/land3", label: "Pass shoulder to shoulder" },
      { id: "inboundWalk/land6", label: "Return to centre" },
    ],
    checks: ["Inspect the closest shoulder and hand gaps.", "Check neither stride stops while passing."],
    camera: { eye: { x: 3.65, y: 3.27, z: 2.47 }, target: { x: 0, y: 0.87, z: 0 } },
  };
}
