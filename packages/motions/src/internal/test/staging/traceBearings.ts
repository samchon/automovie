import { AutoMovieGeometryCubicPieceOperations as Cubic, AutoMovieGeometryRigidTransform, AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedSamplePresent } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";
import { stageWork } from "./stageWork";

/**
 * Compare what bears a strike on the two sides of its first missed demand.
 * A support limit, a slipped site and a correction can have different times.
 */
export function traceBearings(
  { motion, report, reader, pose }: Required<IPlayedActs>,
  body: string,
  sites: readonly string[],
  follow: readonly string[] = [],
  loads?: (second: number, side: AutoMovieCompilerSide) => unknown,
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
  const transfer = loads && missed.find(({ name, interval }) =>
    name === "support" && interval.end > interval.start)?.interval;
  const first = missed.find(({ interval }) => interval === transfer)
    ?? missed.find(({ worst }) => worst !== null) ?? missed[0];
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
  // A held root can be still while the individual links move the centre of mass.
  const rig = motion.bodies[index]?.rig;
  const masses = transfer && rig ? new Map(rig.rig.links.map(({ id, mass }) => [id, mass])) : undefined;
  const parts = masses && rig ? rig.links.flatMap(({ id }, link) => {
    const mass = masses.get(id);
    return mass && mass.mass > 0 ? [{ id, link, ...mass }] : [];
  }) : [];
  const weigh = (state: IAutoMovieStagedSamplePresent) => {
    const { frames, velocities } = state;
    if (!velocities || !parts.length) return undefined;
    let total = 0, height = 0, speed = 0;
    const links = parts.map(({ id, link, centre, mass }) => {
      const at = 7 * link, rate = 6 * link;
      const offset = AutoMovieGeometryRigidTransform.prepareDirection({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: frames[at + 3]!, y: frames[at + 4]!, z: frames[at + 5]!, w: frames[at + 6]! },
      })(centre);
      const y = frames[at + 1]! + offset.y;
      // The link origin moves, and the offset sweeps about it in world axes.
      const vy = velocities[rate + 1]! + (velocities[rate + 5]! * offset.x - velocities[rate + 3]! * offset.z) / AutoMovieGeometryRotationOperations.RAD2DEG;
      total += mass;
      height += y * mass;
      speed += vy * mass;
      return { id, mass, y, vy };
    });
    return { total, y: height / total, vy: speed / total, links };
  };
  const weighed = new Map<number, ReturnType<typeof weigh>>();
  // The free root is a translation curve. Read the actual one-sided cubic
  // acceleration, without differencing a velocity across the transfer.
  const acceleration = (second: number, side: AutoMovieCompilerSide) => {
    const root = motion.bodies[index]?.placements.find(({ interval: { start, end } }) =>
      side === "left" ? start < second && second <= end : start <= second && second < end);
    if (root?.type !== "free") return undefined;
    const { times, coefficients, width, repeats } = motion.curves[root.place]!;
    const { piece, seconds, outside } = Cubic.locateCurvePiece(times, second, side, repeats?.count);
    return Array.from({ length: width }, (_, axis) =>
      outside ? 0 : Cubic.cubicAcceleration(coefficients, 4 * (piece * width + axis), seconds));
  };
  const midpoint = transfer && (transfer.start + transfer.end) / 2;
  if (midpoint !== undefined) times.add(midpoint);
  const samples = Array.from(times, (second) => (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second, side, rates: true });
    const found = sample.bodies[index];
    if (found?.type !== "present") return { second, side, absent: true };
    if (transfer && (((second === transfer.start || second === midpoint) && side === "right") || (second === transfer.end && side === "left")))
      weighed.set(second, weigh(found));
    const at = pose(body, sample);
    const point = {
      second, side, root: at(null).position, velocity: found.velocities?.slice(0, 6),
      ...(transfer && {
        acceleration: acceleration(second, side),
        present: Array.from(sample.relations, (i) => motion.relations[i]!.statement.path),
      }),
      values: Array.from(found.values),
      rates: found.rates && Array.from(found.rates),
      velocities: found.velocities && Array.from(found.velocities),
      sites: sites.map((site) => [site, at(site).position]),
      active: motion.relations.flatMap(({ interval: { start, end }, statement }) =>
        (side === "left" ? start < second && second <= end : start <= second && second < end)
          ? [statement.path.join("/")] : []),
    };
    if (!transfer) return point;
    // A load query can itself be interrupted. Save the pose and the exact
    // active set before preparing it, independently of Vitest's error limit.
    stageWork.current()?.mark("support pose", point);
    const forces = loads?.(second, side);
    stageWork.current()?.mark("support loads", { second, side, forces });
    return { ...point, loads: forces };
  }));
  const pressure = () => {
    if (!transfer || !parts.length) return undefined;
    const { start, end } = transfer;
    const a = weighed.get(start), b = weighed.get(end);
    if (!a || !b) return undefined;
    const mid = weighed.get((start + end) / 2);
    const changes = a.links.map(({ id, mass, y, vy }, i) => {
      const last = b.links[i]!;
      return { id, mass, delta: mass * (last.vy - vy), residual: mass * ((last.y - y) / (end - start) - (vy + last.vy) / 2) };
    });
    const greatest = (field: "delta" | "residual") => changes.reduce((best, one) => Math.abs(one[field]) > Math.abs(best[field]) ? one : best);
    return {
      mass: a.total, samples: [a, mid, b].map((one) => one && [one.y, one.vy]),
      momentum: greatest("delta"), secant: greatest("residual"),
    };
  };
  // Compare a local reversal with the whole supporting movement. Sample
  // only the requested joints and reuse the same compiled reader.
  const support = transfer ?? containing.find(({ path }) => path === first?.name);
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
  const measured = pressure();
  if (transfer) stageWork.current()?.mark("support interval", {
    body, first, containing, changesOfPose, pressure: measured,
    clock: motion.instants.filter(({ second }) => second !== null && transfer.start <= second && second <= transfer.end),
  });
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
    earliest: missed[0], first, pressure: measured, containing, changesOfPose, axes, sides, travel,
    coordinates: motion.bodies[index]?.rig.coordinates.map(({ of, axis }) => [of, axis]),
    samples,
    clock: motion.instants.map(({ statement, second }) => [statement.path.join("/"), second]),
    corrections: changes?.map(({ coordinate, interval, most, worst }) => [coordinate, interval, most, worst]),
    rounds: report.rounds,
  });
}
