import type { IStepCursor } from "./IStepCursor";
import type { IStepHistory } from "./IStepHistory";
import type { IStepStore } from "./IStepStore";
import { resolveStepStride } from "./resolveStepStride";

/**
 * Prepare the kept states of one fixed-step cursor.
 *
 * A state is copied when the cursor leaves it, so a run that only goes forward
 * costs the same advances with or without the store. As in MuJoCo
 * `da8449a12f4c`, `src/engine/engine_support.c` (`mj_getState` and
 * `mj_setState`, l.213-255), a kept state is the complete integration state, so
 * continuing from it repeats the operations of a replay from step zero.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the complete state of
 * an integration
 * @param subject Names the simulation in a refusal.
 * @param steps The interval's last step unless `history` declares one.
 * @param stateBytes The bytes of one saved state.
 */
export function prepareStepStore<State>(
  subject: string,
  steps: number,
  stateBytes: number,
  history: IStepHistory,
  cursor: IStepCursor<State>,
): IStepStore {
  const last: number = history.steps ?? steps;
  const stride: number = resolveStepStride(subject, last, stateBytes, history);
  // Index i holds step (i + 1) * stride. Entries from `held` on are dropped
  // states that lend their storage to the next copy.
  const states: State[] = [];
  let held: number = 0;

  /** The index after the latest kept state at or before a step. */
  function keptThrough(step: number): number {
    return Math.min(Math.floor(step / stride), held);
  }

  function restore(step: number): void {
    const kept: number = keptThrough(step);
    if (kept === 0) cursor.reset();
    else cursor.load(states[kept - 1]!, kept * stride);
  }

  function record(): void {
    if (cursor.step > last || cursor.step !== (held + 1) * stride) return;
    states[held] = cursor.save(states[held]);
    ++held;
  }

  return {
    stride,
    record,
    seek: (step: number, advance: (to: number) => void): void => {
      if (cursor.step > step || keptThrough(step) * stride > cursor.step) {
        record();
        restore(step);
      }
      while (cursor.step < step) {
        record();
        advance(
          Math.min(step, (Math.floor(cursor.step / stride) + 1) * stride),
        );
      }
    },
    invalidate: (from: number): void => {
      held = Math.min(held, Math.max(0, Math.ceil(from / stride) - 1));
      if (cursor.step >= from) restore(Math.max(0, from - 1));
    },
  };
}
