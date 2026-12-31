import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import type { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import type { IFluidReading } from "./IFluidReading";
import { copyFluidState } from "./copyFluidState";
import { prepareFluidReader } from "./prepareFluidReader";

/**
 * Prepare a replay of a caller-admitted fluid domain from its authored depths
 * and still faces to absolute steps of its fixed clock.
 *
 * A step beyond `maxSteps` gives the fluid at that step, and one behind a depth or
 * a speed that no number holds gives it at the last step before. So the fluid stands
 * from there on, and the state tells by its own `step` which one it is. A step below
 * zero gives the authored state, and one between two steps the earlier of them.
 *
 * Storage uses a unit-invariant byte budget (`STEP_HISTORY_BYTES`, 64 MiB):
 * when the state arrays, total volume and three ledgers fit for all steps, each is
 * kept; beyond that byte budget, replay transparently
 * falls back to checkpointed `prepareStepStore`, returning the bit-identical
 * `IAutoMovieFluidState` for every reachable step `0..last`, independent of
 * length, mass, or time units.
 *
 * A step is solved when it or a later one is first asked. With a custom history
 * budget or stride, or beyond the byte budget, a read at or after the last one
 * advances from it and an earlier step replays from the nearest kept checkpoint.
 */
export function prepareFluidDomainReplay(
  domain: IAutoMovieFluidDomain,
  history: AutoMoviePhysicsStepHistoryOperations.IStepHistory = {},
): (step: number) => IAutoMovieFluidState {
  const read: (step: number) => IFluidReading = prepareFluidReader(
    domain,
    history,
  );
  return (step: number): IAutoMovieFluidState =>
    copyFluidState(domain, read(step));
}
