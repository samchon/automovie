import type { IPlayedActs } from "./IPlayedActs";

/** The paths of the statements that the report tells as not met, so that a test names the one which asks for the impossible. */
export function listMissed({ report }: Pick<IPlayedActs, "report">): readonly string[] {
  return report.statements.flatMap(({ statement, answers }) =>
    answers.some(({ outcome }) => outcome.type !== "met") ? [statement.path.join("/")] : []);
}
