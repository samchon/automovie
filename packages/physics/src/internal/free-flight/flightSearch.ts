import type { IFlightCase } from "./IFlightCase";

/**
 * Give the last known change and the end of the trial under an unknown
 * future force. Preserve the eight doublings of the initial flight time
 * after that change. A final constant acceleration has its own solution.
 */
export function flightSearch(
  outside: IFlightCase["outside"],
  trial: number,
  targetStops: number,
): { readonly pending: number; readonly horizon: number; readonly retreatFrom: number } {
  const jumps = outside?.jumps;
  let pending = Math.max(targetStops, jumps?.[jumps.length - 1] ?? -Infinity, outside?.freeFrom ?? -Infinity);
  // A change of slope can redirect a launch without a jump. When the
  // reader knows the end of all changing laws, later knots of an even
  // law (including the end of its preparation interval) cannot do so.
  if (outside && !outside.even) {
    if (outside.evenFrom !== undefined) pending = Math.max(pending, outside.evenFrom);
    else if (outside.freeFrom === undefined) {
      const { changes, varies } = outside.enclosure ?? outside;
      for (const bound of [changes, varies, outside.size]) {
        if (!bound) continue;
        const knots = bound.knots;
        for (let i = knots.length - 1; i >= 0; --i) {
          if (knots[i] === Infinity) continue;
          pending = Math.max(pending, knots[i]!);
          break;
        }
      }
    }
  }
  // Losing drag need not end a monotone retreat. Keep the original
  // search horizon for a launch that cannot prove this shortcut.
  const retreatFrom = outside?.dissipative &&
    !outside.pushes.length && !outside.limits.length
    ? targetStops : pending;
  return { pending, horizon: pending + trial * (1 << DOUBLINGS), retreatFrom };
}

/** The trial covers 256 initial intervals for a heavily damped flight. */
const DOUBLINGS: number = 8;
