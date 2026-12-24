import type { IViewerClock } from "./IViewerClock";

/** Release what a running clock holds. A closed clock opens again when read. */
export function closeViewerClock(clock: IViewerClock): void {
  clock.compiler?.close();
  delete clock.compiler;
}
