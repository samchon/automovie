import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IInspectorEventTick } from "./IInspectorEventTick";

/**
 * Gather events in time order into ticks at least `spacing` seconds apart. An
 * event closer than that to the first event of the tick before it joins that
 * tick, as does one at the same second.
 */
export function groupInspectorEvents(
  events: readonly IAutoMovieRenderDrawScene.IEvent[],
  spacing: number,
): IInspectorEventTick[] {
  const ticks: IInspectorEventTick[] = [];
  for (const { seconds, label, source } of events) {
    const at: string = `${Number(seconds.toFixed(6))} s`;
    const text: string =
      source === undefined ? `${label} at ${at}` : `${label} (${source}) at ${at}`;
    const last: IInspectorEventTick | undefined = ticks.at(-1);
    if (
      last === undefined ||
      (seconds > last.seconds && seconds - last.seconds >= spacing)
    )
      ticks.push({ seconds, labels: [text] });
    else last.labels.push(text);
  }
  return ticks;
}
