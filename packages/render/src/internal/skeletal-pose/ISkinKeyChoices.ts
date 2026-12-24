import type { ISkinKeyChoice } from "./ISkinKeyChoice";

/** Keeps which poses of a motion became keys. */
export interface ISkinKeyChoices {
  /** The keys that were chosen, increasing, null for a choice that is not known. */
  readonly read: (choice: ISkinKeyChoice) => Promise<readonly number[] | null>;

  /**
   * Keep a finished choice.
   *
   * @param asked Every pose whose surface the choice asked for.
   * @param keys The poses that became keys, increasing.
   */
  readonly write: (
    choice: ISkinKeyChoice,
    asked: readonly number[],
    keys: readonly number[],
  ) => void;
}
