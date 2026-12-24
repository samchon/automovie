import type { IInspectionClock } from "./IInspectionClock";
import type { IInspectionCosts } from "./IInspectionCosts";
import type { IInspectionWork } from "./IInspectionWork";

/**
 * Start the clock of one inspection that shares a frame with the picture.
 *
 * Work is asked for in units before it starts. A unit whose cost was measured
 * before is refused when it does not fit into the time left, so a large one
 * never interrupts playback. While the picture stands still the first unit of a
 * frame is always admitted: a longer frame is not seen there, and every check
 * comes to its end after enough frames.
 *
 * Work that cannot be asked for, such as reading where the parts stand, can
 * still take longer than the share. The excess is a debt that the next frames
 * of playback pay, so the inspections take their share on average. A picture
 * that stands still leaves no debt.
 *
 * @param props.milliseconds The share of each frame.
 * @param props.still Whether the preceding inspection saw the same instant.
 * @param props.costs What the earlier inspections of the mount measured.
 * @param props.now Milliseconds of a steady clock.
 */
export function createInspectionClock(props: {
  readonly milliseconds: number;
  readonly still: boolean;
  readonly costs: IInspectionCosts;
  readonly now: () => number;
}): IInspectionClock {
  const { milliseconds, still, costs, now } = props;
  if (still) costs.debt = 0;
  const share: number = milliseconds - costs.debt;
  const start: number = now();
  let admitted: boolean = false;
  let running:
    | {
        readonly work: IInspectionWork;
        readonly since: number;
      }
    | undefined;
  /** Measure the unit that ended when the next question came. */
  function settle(at: number): void {
    if (running === undefined) return;
    const { work, since } = running;
    if (work.count > 0) costs.units.set(work.kind, (at - since) / work.count);
    running = undefined;
  }
  return {
    skipped: share <= 0,
    expired: (next): boolean => {
      const at: number = now();
      settle(at);
      const left: number = share - (at - start);
      if (next === undefined) return left <= 0;
      const first: boolean = still && !admitted;
      const cost: number = (costs.units.get(next.kind) ?? 0) * next.count;
      if (!first && (left <= 0 || cost > left)) return true;
      admitted = true;
      running = { work: next, since: at };
      return false;
    },
    finish: (): void => {
      const at: number = now();
      settle(at);
      costs.debt = still ? 0 : Math.max(0, at - start - share);
    },
  };
}
