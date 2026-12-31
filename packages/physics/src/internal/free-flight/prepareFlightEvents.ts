import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** End steps at jumps and changes of law. Keep pushes at each jump in law order. */
export function prepareFlightEvents(outside: AutoMoviePhysicsInfluencePreparing.IReader | null) {
  if (!outside) return null;
  const { jumps, pushes } = outside;
  // A continuous pulse can start and end between two readings. Use
  // the same boundaries for the predictor and its coarser comparison.
  const { changes, varies } = outside.enclosure ?? outside;
  const lists = [jumps];
  if (!outside.even) {
    for (const bound of [changes, varies, outside.size]) {
      const knots = bound?.knots;
      if (knots?.length && !lists.includes(knots)) lists.push(knots);
    }
  }
  const positions = lists.map(() => 0);
  const bySecond = new Map<number, AutoMoviePhysicsInfluencePreparing.IPush[]>();
  for (const push of pushes) {
    const second = push.second;
    const row = bySecond.get(second);
    if (row) row.push(push);
    else bySecond.set(second, [push]);
  }
  let next = -Infinity;
  return {
    until: (now: number, end: number): number => {
      if (next <= now) {
        next = Infinity;
        for (let k = 0; k < lists.length; ++k) {
          const marks = lists[k]!;
          let index = positions[k]!;
          while (index < marks.length) {
            const mark: number = marks[index]!;
            if (mark > now) {
              if (mark < next) next = mark;
              break;
            }
            ++index;
          }
          positions[k] = index;
        }
      }
      return Math.min(next, end);
    },
    pushes: (second: number): readonly AutoMoviePhysicsInfluencePreparing.IPush[] =>
      bySecond.get(second) ?? [],
  };
}
