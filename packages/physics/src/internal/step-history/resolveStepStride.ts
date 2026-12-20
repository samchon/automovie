import type { IStepHistory } from "./IStepHistory";
import { STEP_HISTORY_BYTES } from "./STEP_HISTORY_BYTES";

/**
 * Choose how many steps separate kept states before any is allocated.
 *
 * States are kept at the stride's multiples up to the interval's end; step zero
 * comes from the simulation's own rest.
 *
 * @param subject Names the simulation in a refusal.
 * @param steps The interval's last step.
 * @param stateBytes The bytes of one state.
 */
export function resolveStepStride(
  subject: string,
  steps: number,
  stateBytes: number,
  history: IStepHistory,
): number {
  const bytes: number = history.bytes ?? STEP_HISTORY_BYTES;
  const affordable: number = Math.floor(bytes / stateBytes);
  if (history.stride === undefined)
    return Math.floor(steps / (affordable + 1)) + 1;
  if (!Number.isSafeInteger(history.stride) || history.stride < 1)
    throw new RangeError(
      `${subject} needs a positive whole number of steps between kept states, not ${history.stride}`,
    );
  const kept: number = Math.floor(steps / history.stride);
  if (kept > affordable)
    throw new RangeError(
      `${subject} keeps ${kept} states of ${stateBytes} bytes every ${history.stride} steps through step ${steps}: ${kept * stateBytes} bytes exceed the ${bytes}-byte budget`,
    );
  return history.stride;
}
