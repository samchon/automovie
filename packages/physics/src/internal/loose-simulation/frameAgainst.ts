import { FRAME } from "../influence/FRAME";
import { turnInto } from "../influence/turnInto";

/** Read a frame in the axes of another one, as a frame that stands. */
export function frameAgainst(
  carrier: Float64Array,
  frame: Float64Array,
): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  out.set(
    turnInto(
      carrier,
      0,
      frame[0] - carrier[0],
      frame[1] - carrier[1],
      frame[2] - carrier[2],
    ),
    0,
  );
  for (let column: number = 0; column < 3; ++column)
    for (
      const [row, value] of
      turnInto(carrier, 0, frame[3 + column], frame[6 + column], frame[9 + column]).entries()
    )
      out[3 +
      3 * row +
      column] =
      value;
  return out;
}
