import type { IAutoMovieActionEvent } from "@automovie/interface";

import type { IInspectorEventTick } from "./IInspectorEventTick";

/**
 * Gather events in film order into ticks at least `spacing` seconds apart. An
 * event closer than that to the tick before it joins that tick.
 */
export function groupInspectorEvents(
  events: readonly IAutoMovieActionEvent[],
  spacing: number,
): IInspectorEventTick[] {
  const ticks: IInspectorEventTick[] = [];
  for (const { seconds, performer, action, name } of events) {
    const label: string = `${performer} ${action} ${name} at ${Number(seconds.toFixed(6))} s`;
    const last: IInspectorEventTick | undefined = ticks.at(-1);
    if (last === undefined || seconds - last.seconds >= spacing)
      ticks.push({ seconds, labels: [label] });
    else last.labels.push(label);
  }
  return ticks;
}
