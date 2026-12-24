import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";

/** The ids that a list of statements declares in its scope. */
export function idsOf(statements: readonly (IAutoMovieStagingStatement | StatementDraft)[]): ReadonlySet<string> {
  return new Set(statements.map(({ id }: { readonly id: string }): string => id));
}
