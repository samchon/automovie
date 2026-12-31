import { STATE } from "../free-flight/STATE";

/**
 * Read the state of a rigid body at the begin of a step, with the speeds that it has within the step.
 *
 * @param from States of all rigid bodies before the step.
 * @param after Those at its end.
 * @param isEven Whether the step goes all of its way at the speed of its end, as one of first order does.
 */
export function readStepBegin(
  from: Float64Array,
  after: Float64Array,
  rigid: number,
  isEven: boolean,
): Float64Array {
  const first: number = STATE * rigid;
  const begun: Float64Array = from.slice(first, first + STATE);
  if (isEven) begun.set(after.subarray(first + 7, first + STATE), 7);
  return begun;
}
