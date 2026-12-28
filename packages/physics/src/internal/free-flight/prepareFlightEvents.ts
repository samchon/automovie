import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Read the next jump of a forward flight and the pushes at each jump in law order. */
export function prepareFlightEvents(outside: AutoMoviePhysicsInfluencePreparing.IReader | null) {
  if (!outside) return null;
  const { jumps, pushes } = outside;
  const bySecond = new Map<number, AutoMoviePhysicsInfluencePreparing.IPush[]>();
  for (const push of pushes) {
    const second = push.second;
    const row = bySecond.get(second);
    if (row) row.push(push);
    else bySecond.set(second, [push]);
  }
  let index = 0;
  let next = jumps[index];
  return {
    until: (now: number, end: number): number => {
      while (next !== undefined && next <= now) next = jumps[++index];
      return next === undefined ? end : Math.min(next, end);
    },
    pushes: (second: number): readonly AutoMoviePhysicsInfluencePreparing.IPush[] =>
      bySecond.get(second) ?? [],
  };
}
