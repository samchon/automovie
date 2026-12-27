import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Replay every cut in both orders, then interleave distant neighbours. */
export function sessionSeeks(
  motion: IAutoMovieStagedMotion,
  knotSecond: (times: Float64Array, knot: number, pass: number) => number,
): number[] {
  const { start, end } = motion.interval;
  const times = new Set([start, end]);
  for (const { times: knots, repeats } of motion.curves) {
    for (let pass = 0; pass < (repeats?.count ?? 1); ++pass)
      for (let knot = 0; knot < knots.length; ++knot) times.add(knotSecond(knots, knot, pass));
  }
  for (const { second } of [...motion.events, ...motion.instants])
    if (second !== null) times.add(second);
  for (const body of motion.bodies) {
    for (const { second } of body.opened ?? []) times.add(second);
    for (const { interval, step } of body.loose) {
      for (let i = 1; step > 0 && interval.start + step * i < interval.end; ++i)
        times.add(interval.start + step * i);
    }
  }
  for (const interval of [
    ...motion.orders.map((one) => one.interval),
    ...motion.relations.map((one) => one.interval),
    ...motion.bodies.flatMap((body) => body.exists),
    ...motion.bodies.flatMap((body) =>
      [...body.placements, ...body.loose, ...(body.parted ?? [])].map((one) => one.interval)),
    ...(motion.groups ?? []).map((one) => one.interval),
    ...(motion.surfaces ?? []).map((one) => one.interval),
    ...(motion.layers ?? []).flatMap((one) => [...one.lays, ...one.given].map((lay) => lay.interval)),
  ]) {
    times.add(interval.start);
    times.add(interval.end);
  }
  const forward = [...times].filter((at) => at >= start && at <= end)
    .sort((a, b) => a - b);
  const shuffled = forward.map((_, i) =>
    forward[i % 2 ? (i - 1) / 2 : forward.length - 1 - i / 2]!);
  return [...forward, ...forward.slice().reverse(), ...shuffled];
}
