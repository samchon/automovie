import { AutoMovieRenderFrameGrid } from "@automovie/render";
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ChangeEvent,
  type JSX,
  type RefObject,
} from "react";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import { formatInspectorSecond } from "../inspection/formatInspectorSecond";
import { stopInspectorTime } from "../inspection/stopInspectorTime";

/**
 * The playhead's slider and clock, the one component that reads the playhead's second and so the only one a playing frame re-renders; the time panel reads only whether it plays.
 *
 * Moving the slider seeks to a regular frame or the exact end and dispatches the second as a `time` edit. Without a frame rate, the slider seeks directly in seconds. A pause or playback reaching the end also dispatches its second, so the request names the picture left on screen. The slider announces its second and, when available, its frame number.
 */
export function InspectorTimeReadout(
  props: IInspectorTimeReadoutProps,
): JSX.Element {
  const snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot = useSyncExternalStore(
    props.playhead.subscribe,
    props.playhead.getSnapshot,
  );

  // When playback stops, by a pause or at the end, the stopped second becomes the request's.
  const was: RefObject<boolean> = useRef<boolean>(snapshot.playing);
  const { dispatch } = props;
  useEffect((): void => {
    const stop: IAutoMovieViewerInspectorAction.ITime | null =
      stopInspectorTime(was.current, snapshot);
    if (stop !== null) dispatch(stop);
    was.current = snapshot.playing;
  }, [snapshot, dispatch]);

  // Integer slider positions keep the end reachable even between regular frames.
  const { fps }: typeof props = props;
  const { durationSeconds, seconds }: AutoMovieViewerInspectorPlayhead.ISnapshot =
    snapshot;
  const last: number =
    fps === null
      ? durationSeconds
      : AutoMovieRenderFrameGrid.last(durationSeconds, fps);
  const position: number =
    fps === null
      ? seconds
      : AutoMovieRenderFrameGrid.nearest(seconds, durationSeconds, fps, last);

  const slider: JSX.Element = (
      <input
        type="range"
        aria-label="Second"
        aria-valuetext={
          fps === null
            ? `${formatInspectorSecond(seconds, fps)} seconds`
            : `${formatInspectorSecond(seconds, fps)} seconds, frame ${position} of ${last}`
        }
        min={0}
        max={last}
        step={fps === null ? "any" : 1}
        value={position}
        style={{ flex: "1 1 auto" }}
        onChange={(event: ChangeEvent<HTMLInputElement>): void => {
          const value: number = event.currentTarget.valueAsNumber;
          props.playhead.seek(
            fps === null
              ? value
              : AutoMovieRenderFrameGrid.time(value, durationSeconds, fps),
          );
          props.dispatch({
            type: "time",
            seconds: props.playhead.getSnapshot().seconds,
          });
        }}
      />
  );
  return (
    <>
      {props.ticks === null ? (
        slider
      ) : (
        <div style={{ flex: "1 1 auto", display: "flex", flexDirection: "column" }}>
          {slider}
          {props.ticks}
        </div>
      )}
      <output style={{ fontVariantNumeric: "tabular-nums" }}>
        {formatInspectorSecond(seconds, fps, true)} /{" "}
        {formatInspectorSecond(durationSeconds, fps, true)} s
      </output>
    </>
  );
}

interface IInspectorTimeReadoutProps {
  /**
   * The playhead shown and sought.
   */
  playhead: AutoMovieViewerInspectorPlayhead;

  /**
   * The subject's frames per second, so the slider steps from frame to frame of its grid, as a capture's seconds do; null before a subject is ready, when the slider steps freely.
   */
  fps: number | null;

  /**
   * The event ticks under the slider, or null for a subject without events. The panel creates them, so a playing frame passes the same element on and does not render them again.
   */
  ticks: JSX.Element | null;

  /**
   * Where the sought second goes.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
