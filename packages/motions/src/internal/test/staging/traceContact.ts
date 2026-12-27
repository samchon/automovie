import type { IPlayedActs } from "./IPlayedActs";

/** Read the two sides of a missed contact, including which placements and relations were used. */
export function traceContact(
  played: Required<IPlayedActs>,
  seconds: readonly number[],
  parts: Readonly<Record<string, readonly string[]>>,
) {
  return [...new Set(seconds)].flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = played.reader.read({ second, side, rates: true });
    const bodies = Object.entries(parts).map(([id, names]) => {
      const index = played.motion.bodies.findIndex((body) => body.id === id);
      const state = sample.bodies[index];
      if (state?.type !== "present") return { id, absent: true };
      const body = played.motion.bodies[index]!;
      const pose = played.pose(id, sample);
      const joints = body.rig.coordinates.map(({ of, axis }, i) => ({
        of, axis, value: state.values[i], rate: state.rates?.[i],
      })).sort((a, b) => Math.abs(b.rate ?? 0) - Math.abs(a.rate ?? 0)).slice(0, 3);
      return {
        id, root: pose(null), velocity: state.velocities && Array.from(state.velocities.subarray(0, 6)),
        joints, frames: names.map((name) => ({ name, at: pose(name) })),
        placements: body.placements.filter(({ interval }) => interval.start <= second && second <= interval.end),
      };
    });
    return { second, side, bodies, active: Array.from(sample.relations, (index) => played.motion.relations[index]!.statement.path) };
  }));
}
