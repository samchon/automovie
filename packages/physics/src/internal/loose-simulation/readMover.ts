import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { ILooseMover } from "./ILooseMover";

/**
 * Read a frame that something led carries, as a frame in motion.
 *
 * @param own The frame in its link, or `null` for the link itself.
 * @param side Whose rates count at a knot.
 */
export function readMover(
  { move, readFrame }: ILooseMover,
  own: Float64Array | null,
  second: number,
  side: "left" | "right",
): Float64Array {
  const link: Float64Array = new Float64Array(FRAME);
  if (readFrame) readFrame(second, side, link);
  else readMoveFrame(move, second, link, 0, side);
  if (!own) return link;
  const out: Float64Array = new Float64Array(FRAME);
  carryFrame(link, 0, own, 0, out, 0);
  return out;
}
