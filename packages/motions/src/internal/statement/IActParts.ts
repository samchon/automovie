import type { StatementDraft } from "./StatementDraft";

/** What one act states, beside its `begin`. */
export interface IActParts {
  /** Its further moments, with `end` where it has one. */
  readonly moments: readonly StatementDraft[];

  /** What stays when the act is called off. Absent, nothing does. */
  readonly lasting?: readonly StatementDraft[];

  /** What ends when it is called off. */
  readonly way: readonly StatementDraft[];
}
