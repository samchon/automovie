import type { IAutoMovieStagingAnswer, IAutoMovieStagingReport } from "@automovie/interface";
import { AutoMovieKinematicsStagingPlaying } from "@automovie/kinematics";

/** Keep witnesses from the finished report. A compiler finding can cover many passes or omit an untested check. */
export function motionChecks(report: Pick<IAutoMovieStagingReport, "statements" | "limits" | "pairs">): string[] {
  const checks: string[] = [];
  function record(name: string, answer: IAutoMovieStagingAnswer, wish = false): void {
    const state = AutoMovieKinematicsStagingPlaying.judge(answer, wish);
    if (state === null || state === "passed") return;
    const { interval, part, outcome, worst } = answer;
    const address = [
      name, part, `${interval.start}–${interval.end} s`, worst === null ? null : `worst at ${worst} s`,
    ].filter(Boolean).join(", ");
    switch (outcome.type) {
      case "nearest":
      case "impossible":
        checks.push(`${address}: ${outcome.type}, short by ${outcome.remains.value} ${outcome.remains.unit}`);
        break;
      case "untested":
        checks.push(`${address}: untested, missing ${outcome.missing}`);
        break;
      case "undecided":
        checks.push(`${address}: undecided, ${outcome.reason}`);
    }
    for (const hidden of answer.hidden ?? []) checks.push(`${address}: undecided, ${hidden.reason}`);
  }
  for (const { statement, answers, wish, unread } of report.statements) {
    const { path, passes } = statement;
    const name = path.join("/") + (passes.length ? ` [passes ${passes.join(", ")}]` : "");
    for (const answer of answers) record(name, answer, wish);
    if (unread.length) checks.push(`${name}: unread ${unread.join(", ")}`);
  }
  for (const { limit, answer } of report.limits) record(`${limit.body}.${limit.part}.${limit.field}`, answer);
  for (const { a, b, answer } of report.pairs) record(`${a} and ${b}`, answer);
  return checks;
}
