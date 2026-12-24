import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import { carryFrame } from "./carryFrame";
import { readMoveFrame } from "./readMoveFrame";

/**
 * Write the frames of all links of a body from the frame of its root.
 *
 * A link without a movement of its own has the frame of the root.
 *
 * @param root The frame of the root.
 * @param out Takes one frame for each link.
 */
export function readBodyFrames(
  { links }: AutoMoviePhysicsInfluencePreparing.IBody,
  second: number,
  root: Float64Array,
  out: Float64Array,
): void {
  const own: Float64Array = new Float64Array(FRAME);
  for (const [link, { moves }] of links.entries())
    if (moves) {
      readMoveFrame(moves, second, own, 0);
      carryFrame(root, 0, own, 0, out, FRAME * link);
    } else out.set(root.subarray(0, FRAME), FRAME * link);
}
