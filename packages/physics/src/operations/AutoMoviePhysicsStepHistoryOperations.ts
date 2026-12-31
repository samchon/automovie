import type * as iStepHistory from "../internal/step-history/IStepHistory";
import type * as iStepStore from "../internal/step-history/IStepStore";
import * as prepareStepStoreModule from "../internal/step-history/prepareStepStore";

/** Shared step history operations. */
export namespace AutoMoviePhysicsStepHistoryOperations {
  export type IStepHistory = iStepHistory.IStepHistory;
  export type IStepStore = iStepStore.IStepStore;
  export const prepareStepStore = prepareStepStoreModule.prepareStepStore;
}
