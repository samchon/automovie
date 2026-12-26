import { AutoMovieMotionFight } from "@automovie/motions";

import { FLOOR, START, mark, type ISceneRecipe } from "../../catalog/stage";
import { GUARD, PUNCH } from "./fight";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "student", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionFight.strike({
        id: "straight", from: START, body: "student", ground: FLOOR, lead: "left", against: null, speed: null,
        stance: { ...GUARD, length: 0.64, hipsDrop: 0.17, fist: { arrives: 0.43, out: 0.13, ahead: 0.11 } },
        blow: { ...AutoMovieMotionFight.BLOWS.cross, back: { x: -0.22, y: -0.36, z: -0.52 } },
        timing: { ...PUNCH, winds: 0.62, settles: 0.62, sinks: 0.16 },
      }),
    ],
    end: mark("straight/end", 0.45),
    events: [
      { id: "straight/guard", label: "Front stance" },
      { id: "straight/turn", label: "Chamber at hip" },
      { id: "straight/contact", label: "Straight extension" },
      { id: "straight/end", label: "Recover" },
    ],
    checks: ["Follow the fist from hip height along the midline.", "Inspect rear heel contact through the hip turn."],
  };
}
