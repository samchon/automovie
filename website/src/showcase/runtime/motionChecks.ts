import type {
  IAutoMovieStagingAddress, IAutoMovieStagingAnswer, IAutoMovieStagingOpponent,
  IAutoMovieStagingOpponentLimit, IAutoMovieStagingReport,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingPlaying } from "@automovie/kinematics";

function occurrence({ path, passes }: IAutoMovieStagingAddress): string {
  return path.join("/") + (passes.length ? ` [passes ${passes.join(", ")}]` : "");
}

function limitName({ body, part, field, limit }: IAutoMovieStagingOpponentLimit): string {
  return `${body}.${part}.${field} (${limit.value} ${limit.unit})`;
}

function opponent(entry: IAutoMovieStagingOpponent): string {
  return entry.type === "statement" ? occurrence(entry.statement) : limitName(entry);
}

/** Keep witnesses from the finished report. A compiler finding can cover many passes or omit an untested check. */
export function motionChecks(
  report: Pick<IAutoMovieStagingReport, "statements" | "limits" | "pairs">,
  counts?: { passed: number; failed: number; unverified: number },
  clockOrigin?: string,
): string[] {
  const checks: string[] = [];
  function record(source: string | IAutoMovieStagingAddress, answer: IAutoMovieStagingAnswer, wish = false): void {
    const state = AutoMovieKinematicsStagingPlaying.judge(answer, wish);
    if (state === null) return;
    // The clock origin injected by declare() cannot by itself qualify an empty recipe for export.
    const origin = typeof source !== "string" && source.path.length === 1 &&
      source.path[0] === clockOrigin && source.passes.length === 0;
    if (counts !== undefined && !(origin && state === "passed")) ++counts[state];
    if (state === "passed" && !answer.hidden?.length) return;
    const { interval, part, outcome, worst } = answer;
    const address = [
      typeof source === "string" ? source : occurrence(source),
      part, `${interval.start}–${interval.end} s`, worst === null ? null : `worst at ${worst} s`,
    ].filter(Boolean).join(", ");
    switch (outcome.type) {
      case "met":
        break;
      case "nearest":
      case "impossible": {
        const against = outcome.against.length ? `, against ${outcome.against.map(opponent).join(", ")}` : "";
        const reason = outcome.type === "impossible" ? `, ${outcome.reason}` : "";
        checks.push(`${address}: ${outcome.type}, short by ${outcome.remains.value} ${outcome.remains.unit}${against}${reason}`);
        break;
      }
      case "untested":
        checks.push(`${address}: untested, missing ${outcome.missing}`);
        break;
      case "undecided":
        checks.push(`${address}: undecided, ${outcome.reason}`);
    }
    for (const hidden of answer.hidden ?? []) checks.push(`${address}: undecided, ${hidden.reason}`);
  }
  for (const { statement, answers, wish, unread } of report.statements) {
    for (const answer of answers) record(statement, answer, wish);
    if (unread.length) checks.push(`${occurrence(statement)}: unread ${unread.join(", ")}`);
  }
  for (const { limit, answer } of report.limits) record(limitName(limit), answer);
  for (const { a, b, answer, meeting, least } of report.pairs) {
    const contact = meeting ? ` at ${occurrence(meeting)}` : "";
    const clearance = least ? ` (least ${least.value} ${least.unit})` : "";
    record(`${a} and ${b}${contact}${clearance}`, answer);
  }
  return checks;
}
