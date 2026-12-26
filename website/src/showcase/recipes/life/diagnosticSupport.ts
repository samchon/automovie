import { AutoMovieMotionContact } from "@automovie/motions";
import { FLOOR, FREE, START, frame } from "../../catalog/stage";
import { body } from "./performer";

/** Leave the right leg free for a diagnostic sweep. */
export function plantLeftFoot() {
  const fixed = { type: "kept", at: START } as const;
  return AutoMovieMotionContact.bear({
    id: "support", from: START, lasts: null, pose: FREE, balanced: [body],
    ends: [{
      a: FLOOR, b: frame(body, "leftSole"),
      hold: { x: fixed, y: fixed, z: fixed, turnX: fixed, turnY: fixed, turnZ: fixed },
    }],
  });
}
