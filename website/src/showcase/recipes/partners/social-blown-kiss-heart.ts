import { AutoMovieMotionContact, AutoMovieMotionTouch } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { grip, point, reach, withdraw } from "./handling";
import { look, pair, sideView } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: pair(1.25),
    statements: [
      stand("host"), stand("guest"),
      look("host", frame("guest", "head")), look("guest", frame("host", "head")),
      AutoMovieMotionContact.hold({
        id: "heart", from: START, ...grip("host", "right", frame("host", "leftChest")),
        arrives: 0.55, lasts: 0.62, stance: FREE,
      }),
      AutoMovieMotionTouch.blownKiss({
        id: "kiss", from: mark("heart/end"), touch: grip("host", "right", frame("host", "mouth")),
        arrives: 0.47, dwell: 0.2, opens: null, stance: FREE,
        sends: reach(frame("host", "rightPalm"), point(-0.08, 1.48, -0.1), 0.56),
        stays: 0.45, returns: withdraw("host", "right"),
      }),
    ],
    end: mark("kiss/end", 0.2), camera: sideView,
    events: [
      { id: "heart/contact", label: "Hand to heart" },
      { id: "kiss/contact", label: "Bring the hand to the lips" },
      { id: "kiss/sent", label: "Send the kiss" },
    ],
    checks: ["Check that the hand clears the chin on the way out."],
  };
}
