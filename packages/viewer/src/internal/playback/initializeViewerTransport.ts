import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerClock } from "./IViewerClock";
import type { IViewerTransportPlacement } from "./IViewerTransportPlacement";
import type { IViewerTransportState } from "./IViewerTransportState";
import { admitViewerClock } from "./admitViewerClock";
import { createViewerClock } from "./createViewerClock";
import { describeViewerTransport } from "./describeViewerTransport";

/**
 * Admit the source range and the declared clock, stopped at its start.
 *
 * @param options Producer, range, frame rate, clock settings and sound.
 * @returns The transport's state.
 * @throws {Error} When the film clock cannot play the range or the settings.
 */
export function initializeViewerTransport(
  options: AutoMovieViewerTransport.IOptions,
): IViewerTransportState {
  const available: Readonly<AutoMovieViewerTransport.IRange> = Object.freeze({
    start: options.available.start,
    end: options.available.end,
  });
  const interval: readonly [number, number] | undefined =
    options.settings?.interval;
  if (
    interval !== undefined &&
    (!Number.isFinite(interval[0]) ||
      !Number.isFinite(interval[1]) ||
      interval[0] < available.start ||
      interval[1] > available.end)
  )
    throw new Error(
      `Review interval must remain inside [${available.start},${available.end}]`,
    );
  const clock: IViewerClock = createViewerClock(
    [available.start, available.end],
    { rate: options.frameRate, origin: 0 },
  );
  clock.transport = admitViewerClock(clock, options.settings ?? {});
  clock.transport = {
    ...clock.transport,
    second: clock.transport.interval[0],
  };
  const start: IViewerTransportPlacement = {
    second: clock.transport.second,
    side: undefined,
  };
  const state: Omit<IViewerTransportState, "snapshot"> = {
    options,
    clock,
    available,
    displayed: start,
    requested: start,
    pending: false,
    anchor: 0,
    generation: 0,
    starting: false,
    sound: true,
    sounding: false,
    held: null,
    error: null,
    disposed: false,
    listeners: new Set<() => void>(),
  };
  return { ...state, snapshot: describeViewerTransport(state) };
}
