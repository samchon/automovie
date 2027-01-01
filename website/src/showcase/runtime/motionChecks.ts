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
    const show = state !== "passed" || !!answer.hidden?.length;
    // The clock origin injected by declare() cannot by itself qualify an empty recipe for export.
    if (counts !== undefined) {
      if (state === "passed" && clockOrigin !== undefined && typeof source !== "string") {
        const { path, passes } = source;
        if (path.length !== 1 || path[0] !== clockOrigin || passes.length !== 0) ++counts.passed;
        if (show) source = occurrence({ path, passes });
      } else ++counts[state];
    }
    if (!show) return;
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
