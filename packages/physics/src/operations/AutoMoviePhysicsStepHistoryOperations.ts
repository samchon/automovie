import type { IStepHistory as internalIStepHistory } from "../internal/step-history/IStepHistory";
import type { IStepStore as internalIStepStore } from "../internal/step-history/IStepStore";
import { prepareStepStore as internalPrepareStepStore } from "../internal/step-history/prepareStepStore";

/** Shared step history operations. */
export namespace AutoMoviePhysicsStepHistoryOperations {
  export type IStepHistory = internalIStepHistory;
  export type IStepStore = internalIStepStore;
  export const prepareStepStore = internalPrepareStepStore;
}
