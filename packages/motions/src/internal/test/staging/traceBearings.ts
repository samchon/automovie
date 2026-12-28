import type { IPlayedActs } from "./IPlayedActs";

/**
 * Compare what bears a strike on the two sides of its first missed demand.
 * A support limit, a slipped site and a correction can have different times.
 */
export function traceBearings(
  { motion, report, reader, pose }: Required<IPlayedActs>,
  body: string,
  sites: readonly string[],
  follow: readonly string[] = [],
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
  // Compare a local reversal with the whole supporting movement. Sample
  // only the requested joints and reuse the same compiled reader.
  const support = containing.find(({ path }) => path === first?.name);
  const axes = motion.bodies[index]?.rig.coordinates.flatMap(({ of, axis }, i) =>
    follow.includes(of) ? [{ of, axis, i }] : []) ?? [];
  // Contrast the final curve boundaries with the named instants. The public
  // motion does not label which pass of the solver added each knot.
  const subject = motion.bodies[index];
  const knots = (curve: number) => {
    const times = motion.curves[curve]?.times;
    return times && support ? Array.from(times.filter((second) => support.start <= second && second <= support.end)) : [];
  };
  const changesOfPose = !support || !subject || !axes.length ? [] : [
    ...subject.placements.flatMap((part) => part.type === "free" &&
      part.interval.start <= support.end && part.interval.end >= support.start
      ? [{ name: "root", times: knots(part.place) }, { name: "attitude", times: knots(part.attitude) }] : []),
    ...axes.map(({ of, axis, i }) => ({ name: of, axis, times: knots(subject.coordinates[i]!) })),
  ];
  // Check both sides of the actual knots from just before a slip until
  // the next return, including every site on the same rigid support.
  const boundaries = [...new Set(changesOfPose.flatMap((part) => part.times))].sort((a, b) => a - b);
  const start = first?.interval.start ?? 0;
  const after = boundaries.findIndex((second) => second >= start);
  const before = (after < 0 ? boundaries.length : after) - 1;
  const adjacent = boundaries.slice(Math.max(0, before - 1), before + 7);
  const sides = adjacent.flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second, side, rates: true });
    const state = sample.bodies[index];
    if (state?.type !== "present") return { second, side, absent: true };
    const at = pose(body, sample);
    return {
      second, side, root: at(null), velocity: state.velocities && Array.from(state.velocities.subarray(0, 6)),
      axes: axes.map(({ i }) => [state.values[i], state.rates?.[i]]),
      sites: sites.map((name) => [name, at(name)]),
    };
  }));
  const sweep = new Set<number>();
  if (support && axes.length && first) {
    const { start, end } = support;
    for (let i = 0; i <= 8; ++i) {
      sweep.add(start + (first.interval.start - start) * i / 8);
      sweep.add(first.interval.end + (end - first.interval.end) * i / 8);
    }
    for (const { second } of motion.instants) if (second !== null && start <= second && second <= end) sweep.add(second);
    for (const second of times) sweep.add(second);
  }
  const travel = [...sweep].sort((a, b) => a - b).map((second) => {
    const state = reader.read({ second, side: second === support?.end ? "left" : "right", rates: true }).bodies[index];
    return state?.type === "present"
      ? [second, ...axes.map(({ i }) => [state.values[i], state.rates?.[i]])]
      : [second, null];
  });
  const changes = report.corrections?.filter((one) => one.body === body && first &&
    one.interval.start <= first.interval.end && first.interval.start <= one.interval.end);
  return JSON.stringify({
    earliest: missed[0], first, containing, changesOfPose, axes, sides, travel,
    coordinates: motion.bodies[index]?.rig.coordinates.map(({ of, axis }) => [of, axis]),
    samples,
    clock: motion.instants.map(({ statement, second }) => [statement.path.join("/"), second]),
    corrections: changes?.map(({ coordinate, interval, most, worst }) => [coordinate, interval, most, worst]),
    rounds: report.rounds,
  });
}
