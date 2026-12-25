import type { IAutoMovieStagingStatement } from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";

/**
 * The ids that a list of statements declares in its scope.
 *
 * What stands inside a cycle among them is named from here with its pass. Such an id is
 * written as {@link idsOf.passed} gives it, which no id of a statement can be.
 */
export function idsOf(
  statements: readonly (IAutoMovieStagingStatement | StatementDraft)[],
): ReadonlySet<string> {
  return new Set(statements.flatMap((
    statement: IAutoMovieStagingStatement | StatementDraft,
  ): readonly string[] => [
    statement.id,
    ...(statement.type === "cycle" ? statement.members.flatMap((
      { statements: inside },
    ): readonly string[] => inside.map((
      { id },
    ): string => idsOf.passed(id))) : []),
  ]));
}
export namespace idsOf {
  /** The entry of an id that is named with a pass. */
  export function passed(id: string): string {
    return `*/${id}`;
  }
}
