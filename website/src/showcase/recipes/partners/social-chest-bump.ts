import { AutoMovieMotionSocial } from "@automovie/motions";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark } from "../../catalog/stage";
import { reverse } from "./handling";
import { pair, sideView } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const jump = (body: string): AutoMovieMotionSocial.IChestBump.IJump => {
    const kept = { type: "kept", at: START } as const;
    const feet = ["leftSole", "rightSole"].map((part) => ({
      a: FLOOR, b: frame(body, part),
      hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
    }));
    return { leaves: feet, lands: feet, low: FREE, air: FREE, turns: null };
  };
  return {
    actors: pair(0.66),
    statements: [
      AutoMovieMotionSocial.chestBump({
        id: "celebrate", from: START, crouches: 0.4, pushes: 0.25, flies: 0.38,
        jumps: [jump("host"), jump("guest")], share: 0.46, dwell: 0.04, lasts: 0.68,
        meets: [{ a: frame("host", "sternum"), b: reverse(frame("guest", "sternum")) }],
      }),
    ],
    end: mark("celebrate/end"), camera: sideView,
    events: [
      { id: "celebrate/leave", label: "Leave the floor together" },
      { id: "celebrate/contact", label: "Meet at the top" },
      { id: "celebrate/land", label: "Land apart" },
    ],
    checks: ["Inspect the chest contact in flight and both pairs of feet on landing."],
  };
}
