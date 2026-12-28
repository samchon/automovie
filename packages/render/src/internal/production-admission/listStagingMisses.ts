import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionInterval,
  IAutoMovieQuantity,
  IAutoMovieStagingAddress,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";

import type { IStagingMiss } from "./IStagingMiss";

/**
 * List what the played motion of a staging does not reach, does not say or had to
 * assume, each with its bodies and its seconds.
 *
 * It reads the report and judges nothing itself. A statement concerns the bodies that
 * take part in the events it caused, whatever they are, and one without events names
 * none. What speaks of no second holds over the whole motion.
 */
export function listStagingMisses(
  { motion, report }: IAutoMovieStagingCompilation,
): readonly IStagingMiss[] {
  const misses: IStagingMiss[] = [];
  const parties: Map<string, Set<string>> = new Map();
  for (const { statement, bodies } of motion.events) {
    const name: string = nameOf(statement);
    if (!parties.has(name)) parties.set(name, new Set());
    for (const body of bodies) parties.get(name)!.add(motion.bodies[body]!.id);
  }
  function judge(
    subject: string,
    bodies: readonly string[],
    { interval, part, outcome, worst }: IAutoMovieStagingAnswer,
  ): void {
    if (outcome.type === "met") return;
    misses.push({
      code: outcome.type,
      bodies,
      interval,
      worst,
      message: `${subject} ${explain(outcome)}${part === null ? "" : ` This concerns ${part}.`}`,
      ...("remains" in outcome ? { remains: measure(outcome.remains) } : {}),
    });
  }
  function tell(
    code: string,
    bodies: readonly string[],
    message: string,
    interval: IAutoMovieMotionInterval = motion.interval,
    remains?: Measurement,
  ): void {
    misses.push({
      code,
      bodies,
      interval,
      worst: null,
      message,
      ...(remains ? { remains } : {}),
    });
  }

  for (
    const { statement, answers, unread, assumed, removed } of
    report.statements
  ) {
    const name: string = nameOf(statement);
    const bodies: readonly string[] = [...(parties.get(name) ?? [])];
    const subject: string = `The statement ${name}`;
    const needsSpan = unread.length || removed || assumed.length;
    let start = Infinity;
    let end = -Infinity;
    for (const answer of answers) {
      judge(subject, bodies, answer);
      if (needsSpan) {
        start = Math.min(start, answer.interval.start);
        end = Math.max(end, answer.interval.end);
      }
    }
    const span = needsSpan && answers.length ? { start, end } : undefined;
    if (unread.length)
      tell("unread", bodies, `Of the statement ${name} nothing read ${unread.join(", ")}.`, span);
    if (removed)
      tell("removed", bodies, `${subject} lost a share of its addition, because something stronger stood against it.`, span,
        { name: "removed", value: removed, unit: "1" });
    for (const { type, ...values } of assumed)
      tell("assumed", bodies, `For the statement ${name} the compiler assumed "${type}"${
        Object.keys(values).length ? `: ${JSON.stringify(values)}` : ""}.`, span);
  }
  for (const { limit, answer } of report.limits)
    judge(opponentOf(limit), [limit.body], answer);
  for (const { a, b, answer } of report.pairs)
    judge(a === b ? `The distance between parts of ${a}` : `The distance between ${a} and ${b}`,
      a === b ? [a] : [a, b], answer);
  for (const { work, bodies, interval, rounds, remains } of report.rounds)
    tell("unsettled", bodies, `The work "${work}" still changed the motion after ${rounds} rounds.`, interval, measure(remains));
  return misses;
}

type Measurement = IAutoMovieInspectionDiagnostics.IMeasurement;

/** What is missing, without its sign: the unit says of what it is. */
function measure({ value, unit }: IAutoMovieQuantity): Measurement {
  return { name: "remains", value: Math.abs(value), unit };
}

function nameOf({ path, passes }: IAutoMovieStagingAddress): string {
  return path.join("/") + (passes.length ? `#${passes.join(".")}` : "");
}

function opponentOf(opponent: IAutoMovieStagingOpponent): string {
  return opponent.type === "statement"
    ? `The statement ${nameOf(opponent.statement)}`
    : `The limit \`${opponent.field}\` of ${opponent.part} of ${opponent.body}, ${opponent.limit.value} ${opponent.limit.unit},`;
}

function explain(
  outcome: Exclude<IAutoMovieStagingOutcome, { readonly type: "met" }>,
): string {
  if (outcome.type === "untested")
    return `was not tested, because this is missing: ${outcome.missing}.`;
  if (outcome.type === "undecided") return `was not decided: ${outcome.reason}`;
  const { remains, against } = outcome;
  const reason: string = outcome.type === "impossible"
    ? `cannot be met: ${outcome.reason} ${remains.value} ${remains.unit} are missing.`
    : `is missed by ${remains.value} ${remains.unit}.`;
  return against.length
    ? `${reason} Against it stands: ${[...new Set(against.map(opponentOf))].join("; ")}.`
    : reason;
}
