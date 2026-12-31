import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IInspectorEventTick } from "./IInspectorEventTick";
import { prepareQuantityFormat } from "./prepareQuantityFormat";

/**
 * Gather events in time order into ticks at least `spacing` seconds apart. An
 * event closer than that to the first event of the tick before it joins that
 * tick, as does one at the same second.
 *
 * An event may lie between two frames, so its second is told as finely as media
 * are timed.
 */
export function groupInspectorEvents(
  events: readonly IAutoMovieRenderDrawScene.IEvent[],
  spacing: number,
): IInspectorEventTick[] {
  const ticks: IInspectorEventTick[] = [];
  if (!events.length) return ticks;
  const print: (value: number) => string = prepareQuantityFormat({
    unit: "s",
    resolution: MEDIA_STEP,
  });
  for (const { seconds, label, source } of events) {
    const at: string = print(seconds);
    const text: string =
      source === undefined
        ? `${label} at ${at}`
        : `${label} (${source}) at ${at}`;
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

/**
 * The step a browser times pictures and sound in, seconds.
 *
 * @reference [W3C WebCodecs](https://www.w3.org/TR/webcodecs/): whole-microsecond media timestamps
 */
const MEDIA_STEP: number = 1e-6;
