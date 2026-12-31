import type { IPlayedActs } from "./IPlayedActs";

/** What the report answers to each part of the statement at a path, met or not, for the message of a failed check. */
export function answersOf({ report }: Pick<Required<IPlayedActs>, "report">, path: string) {
  return report.statements.flatMap(({ statement, answers, wish }) => statement.path.join("/") !== path ? [] : answers.map(
    ({ part, interval, worst, outcome }) => ({ wish, part, interval, worst, outcome }),
  ));
}
