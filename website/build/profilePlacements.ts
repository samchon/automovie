import type { IAutoMoviePreparationHost } from "@automovie/interface";

import type { IProfileCheckpoint, IProfilePlacement, IProfilePlacements } from "./profileTypes.mjs";

/** A synchronous observer and its running totals for one take. */
export interface IProfileObserver {
  observe(event: IAutoMoviePreparationHost.IEvent): void;
  completed: IProfilePlacements;
}

/** Track direct child time at each active depth of a synchronous take. */
export function profilePlacements(send: (checkpoint: IProfileCheckpoint) => void): IProfileObserver {
  const completed: IProfilePlacements = { count: 0, elapsedMs: 0 };
  const childrenMs: number[] = [];
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type !== "action") return;
    if (event.milliseconds === undefined) {
      if (childrenMs.push(0) !== 1) return;
      // A synchronous placement can block the process before its next event.
      // Publish every outer start, never nested calls, completions or frames.
      send({
        placement: event.performer + "." + event.act,
        observedMs: Number(process.hrtime.bigint()) / 1e6,
        completed: { ...completed },
      });
      return;
    }
    const elapsedMs: number = event.milliseconds;
    const exclusiveMs: number = Math.max(0, elapsedMs - childrenMs.pop()!);
    const outer: boolean = childrenMs.length === 0;
    if (outer) {
      ++completed.count;
      completed.elapsedMs += elapsedMs;
    } else {
      // The child's elapsed time already includes all of its descendants.
      childrenMs[childrenMs.length - 1]! += elapsedMs;
    }
    const longest: boolean = outer && (!completed.longest || completed.longest.elapsedMs < elapsedMs);
    const longestExclusive: boolean = !completed.longestExclusive || completed.longestExclusive.exclusiveMs < exclusiveMs;
    if (longest || longestExclusive) {
      const placement: IProfilePlacement = { performer: event.performer, act: event.act, elapsedMs, exclusiveMs };
      if (longest) completed.longest = placement;
      if (longestExclusive) completed.longestExclusive = placement;
    }
  }
  return { observe, completed };
}
