import type { IPlayedActs } from "./IPlayedActs";

/**
 * Compare what bears a strike on the two sides of its first missed demand.
 * A support limit, a slipped site and a correction can have different times.
 */
export function traceBearings(
  { motion, report, reader, pose }: Required<IPlayedActs>,
  body: string,
  sites: readonly string[],
): string {
  const missed = [
    ...report.statements.flatMap(({ statement, answers, wish }) =>
      wish ? [] : answers.flatMap(({ outcome, wish, interval, worst, part }) =>
        wish || outcome.type === "met" ? [] : [{ name: statement.path.join("/"), part, interval, worst }])),
    ...report.limits.flatMap(({ limit, answer }) => limit.body === body && answer.outcome.type !== "met"
      ? [{ name: limit.field, part: limit.part, interval: answer.interval, worst: answer.worst }]
      : []),
  ].sort((a, b) => a.interval.start - b.interval.start);
  // An undecided support interval can precede the first measured miss.
  const first = missed.find(({ worst }) => worst !== null) ?? missed[0];
  const index = motion.bodies.findIndex(({ id }) => id === body);
  const atMiss = first?.worst ?? first?.interval.start;
  const containing = motion.relations.flatMap(({ statement, interval: { start, end } }) =>
    atMiss !== undefined && start <= atMiss && atMiss <= end
      ? [{ path: statement.path.join("/"), start, end }] : []);
  const times = new Set<number>();
  if (first) {
    times.add(first.interval.start);
    if (first.worst !== null) times.add(first.worst);
    times.add(first.interval.end);
    for (const { path, start, end } of containing) {
      if (path !== first.name) continue;
      times.add(start);
      times.add(end);
    }
  }
  const samples = Array.from(times, (second) => (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second, side, rates: true });
    const found = sample.bodies[index];
    if (found?.type !== "present") return { second, side, absent: true };
    const at = pose(body, sample);
    return {
      second, side, root: at(null).position, velocity: found.velocities?.slice(0, 6),
      values: Array.from(found.values),
      rates: found.rates && Array.from(found.rates),
      velocities: found.velocities && Array.from(found.velocities),
      sites: sites.map((site) => [site, at(site).position]),
      active: motion.relations.flatMap(({ interval: { start, end }, statement }) =>
        (side === "left" ? start < second && second <= end : start <= second && second < end)
          ? [statement.path.join("/")] : []),
    };
  }));
  const changes = report.corrections?.filter((one) => one.body === body && first &&
    one.interval.start <= first.interval.end && first.interval.start <= one.interval.end);
  return JSON.stringify({
    earliest: missed[0], first, containing,
    coordinates: motion.bodies[index]?.rig.coordinates.map(({ of, axis }) => [of, axis]),
    samples,
    clock: motion.instants.map(({ statement, second }) => [statement.path.join("/"), second]),
    corrections: changes?.map(({ coordinate, interval, most, worst }) => [coordinate, interval, most, worst]),
    rounds: report.rounds,
  });
}
