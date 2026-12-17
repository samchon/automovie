import type { IAutoMovieActionEvent } from "@automovie/interface";
import { useSyncExternalStore, type ChangeEvent, type JSX } from "react";

import type { AutoMovieViewerInspectorPlayhead } from "../../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import { InspectorEventTicks } from "../InspectorEventTicks";
import { InspectorTimeReadout } from "../InspectorTimeReadout";

/**
 * The transport under the canvas: one play or pause button, the scrubber and clock, and the preview speed.
 *
 * Play, pause and the speed move only the playhead; the readout turns a stop or a seek into a `time` edit, so the request names the picture left on screen. The button reads only whether the playhead plays, so playing frames do not re-render it; its label says what pressing it does, Play or Pause, and it carries no pressed state, since a toggle's label must not change with its state.
 */
export function InspectorTimePanel(
  props: IProps,
): JSX.Element {
  const playing: boolean = useSyncExternalStore(
    props.playhead.subscribe,
    (): boolean => props.playhead.getSnapshot().playing,
  );
  return (
    <div
      role="group"
      aria-label="Playback"
      style={{ display: "flex", gap: 8, alignItems: "center", margin: "6px 0" }}
    >
      <button
        type="button"
        style={{ minWidth: 64 }}
        onClick={(): void =>
          playing ? props.playhead.pause() : props.playhead.play()
        }
      >
        {playing ? "Pause" : "Play"}
      </button>
      <InspectorTimeReadout
        playhead={props.playhead}
        fps={props.fps}
        ticks={
          props.fps === null || props.events.length === 0 ? null : (
            <InspectorEventTicks
              events={props.events}
              durationSeconds={props.durationSeconds}
              fps={props.fps}
              playhead={props.playhead}
              dispatch={props.dispatch}
            />
          )
        }
        dispatch={props.dispatch}
      />
      <select
        aria-label="Speed"
        defaultValue="1"
        onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
          props.playhead.setRate(Number(event.target.value))
        }
      >
        {RATES.map(
          (rate: number): JSX.Element => (
            <option key={rate} value={String(rate)}>
              {rate}x
            </option>
          ),
        )}
      </select>
    </div>
  );
}

interface IProps {
  /**
   * The playhead driven.
   */
  playhead: AutoMovieViewerInspectorPlayhead;

  /**
   * The subject's frames per second, the slider's step, or null before a subject is ready.
   */
  fps: number | null;

  /**
   * The subject's action events in film order; empty before a subject is ready.
   */
  events: readonly IAutoMovieActionEvent[];

  /**
   * The subject's duration in seconds, zero before a subject is ready.
   */
  durationSeconds: number;

  /**
   * Where a paused or sought second goes.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}

/**
 * Preview speeds offered, as multiples of real time.
 */
const RATES: readonly number[] = [0.1, 0.25, 0.5, 1, 2];
