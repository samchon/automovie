import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import { carryFrame } from "./carryFrame";
import { readMoveFrame } from "./readMoveFrame";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare the reading of a frame, on a link or by itself.
 *
 * @returns The reader, or the number of the body when it is not one of `bodies`.
 */
export function prepareFrameReader(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IFrameReader | number {
  if (frame.type === "moves") return (second, _, out): void => readMoveFrame(frame.move, second, out, 0);
  if (frame.type === "told") return (second, _, out): void => frame.read(second, out);
  const index: number = bodies.findIndex(({ body }) => body === frame.body);
  if (index < 0) return frame.body;
  const own: Float64Array = new Float64Array(FRAME);
  writeStillFrame(frame.at, own, 0);
  return (_, links, out): void => carryFrame(links[index], FRAME * frame.link, own, 0, out, 0);
}
