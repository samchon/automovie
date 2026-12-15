import type { IAutoMoviePreparationHost } from "@automovie/interface";

import type { IProfileCheckpoint, IProfilePlacements } from "./profileTypes.mjs";

/** A synchronous observer and its running totals for one take. */
export interface IProfileObserver {
  observe(event: IAutoMoviePreparationHost.IEvent): void;
  completed: IProfilePlacements;
}

/** Collect one take's outer placements with constant storage. */
export function profilePlacements(send: (checkpoint: IProfileCheckpoint) => void): IProfileObserver {
  const completed: IProfilePlacements = { count: 0, elapsedMs: 0 };
  let depth: number = 0;
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type !== "action") return;
    if (event.milliseconds === undefined) {
      if (depth++ !== 0) return;
      // A synchronous placement can block this worker before its next event.
      // Publish every outer start, never nested calls, completions or frames.
      send({
        placement: event.performer + "." + event.act,
        observedMs: performance.now(),
        completed: { ...completed },
      });
    } else if (--depth === 0) {
      ++completed.count;
      completed.elapsedMs += event.milliseconds;
      if (!completed.longest || completed.longest.elapsedMs < event.milliseconds)
        completed.longest = { performer: event.performer, act: event.act, elapsedMs: event.milliseconds };
    }
  }
  return { observe, completed };
}
