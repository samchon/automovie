import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";

/** The playhead's state as its readers see it. */
export function describeInspectorPlayhead(
  state: Omit<IInspectorPlayheadState, "snapshot">,
): AutoMovieViewerInspectorPlayhead.ISnapshot {
  const { transport, jump }: IInspectorPlayheadState["clock"] = state.clock;
  return {
    seconds: state.seconds,
    durationSeconds: state.durationSeconds,
    playing: transport.playing,
    interval: transport.interval,
    grid: transport.grid,
    rate: transport.rate,
    mode: transport.mode,
    jump,
  };
}
