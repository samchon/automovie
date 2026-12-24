import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";

/** The transport's state as its readers see it. */
export function describeViewerTransport(
  state: Omit<IViewerTransportState, "snapshot">,
): AutoMovieViewerTransport.ISnapshot {
  const { transport, jump }: IViewerTransportState["clock"] = state.clock;
  return {
    seconds: state.displayed.second,
    side: state.displayed.side ?? null,
    wanted: state.requested.second,
    playing: transport.playing,
    sound: state.sound,
    error: state.error,
    clock: transport.clock,
    interval: transport.interval,
    grid: transport.grid,
    rate: transport.rate,
    mode: transport.mode,
    jump,
  };
}
