import { AutoMovieRenderFrameGrid } from "@automovie/render";
import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type JSX,
  type RefObject,
} from "react";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import { prepareInspectorSecond } from "../inspection/prepareInspectorSecond";
import { readInspectorEventTime } from "../inspection/readInspectorEventTime";
import { stopInspectorTime } from "../inspection/stopInspectorTime";
import { InspectorSlider } from "./InspectorSlider";

/**
 * The playhead's slider and clock, the one component that reads the playhead's second and so the only one a playing frame re-renders; the time panel reads only whether it plays.
 *
 * Moving the slider seeks to a regular frame or the exact end and dispatches the second as a `time` edit. Without a frame rate, the slider seeks directly in seconds. A pause or playback reaching the end also dispatches its second, so the request names the picture left on screen. The slider announces its second and, when available, its frame number.
 */
export function InspectorTimeReadout(
  props: IInspectorTimeReadoutProps,
): JSX.Element {
  const {
    playhead,
    fps,
    dispatch,
    prepareSecond = prepareInspectorSecond,
  }: IInspectorTimeReadoutProps = props;
  const snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot =
    useSyncExternalStore(
      playhead.subscribe,
      playhead.getSnapshot,
      playhead.getSnapshot,
    );

  // When playback stops, by a pause or at the end, the stopped second becomes the request's.
  const was: RefObject<boolean> = useRef<boolean>(snapshot.playing);
  useEffect((): void => {
    const stop: IAutoMovieViewerInspectorAction.ITime | null =
      stopInspectorTime(was.current, snapshot);
    if (stop !== null) dispatch(stop);
    was.current = snapshot.playing;
  }, [snapshot, dispatch]);

  // Frame numbers keep the end reachable even between regular frames.
  const {
    durationSeconds,
    seconds,
  }: AutoMovieViewerInspectorPlayhead.ISnapshot = snapshot;
  const last: number = useMemo(
    (): number =>
      fps === null
        ? durationSeconds
        : AutoMovieRenderFrameGrid.last(durationSeconds, fps),
    [durationSeconds, fps],
  );
  const position: number =
    fps === null
      ? seconds
      : AutoMovieRenderFrameGrid.nearest(seconds, durationSeconds, fps, last);
  function seek(next: number): void {
    playhead.seek(next);
    dispatch({ type: "time", seconds: playhead.getSnapshot().seconds });
  }
  // A number format is slow to open, so the clock keeps its own while it runs.
  const say: (seconds: number) => string = useMemo(
    (): ((seconds: number) => string) => prepareSecond(fps),
    [prepareSecond, fps],
  );
  const show: (seconds: number) => string = useMemo(
    (): ((seconds: number) => string) => prepareSecond(fps, true),
    [prepareSecond, fps],
  );
  const durationLabel: string = useMemo(
    (): string => show(durationSeconds),
    [show, durationSeconds],
  );
  const second: string = `${say(seconds)} seconds`;
  return (
    <>
      <div className="am-scrubber">
        <InspectorSlider
          label="Second"
          text={fps === null ? second : `${second}, frame ${position} of ${last}`}
          at={position}
          last={last}
          step={fps === null ? null : 1}
          share={durationSeconds > 0 ? seconds / durationSeconds : 0}
          slide={(share: number): void =>
            seek(
              readInspectorEventTime(
                share * durationSeconds,
                durationSeconds,
                fps,
              ),
            )
          }
          move={(place: number): void =>
            seek(
              fps === null
                ? place
                : AutoMovieRenderFrameGrid.time(place, durationSeconds, fps),
            )
          }
        />
        {props.ticks}
      </div>
      <output className="am-clock">
        {show(seconds)} / {durationLabel} s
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

  /**
   * Optional second formatter factory for internal verification without
   * wrapping global `Intl.NumberFormat`.
   */
  prepareSecond?: typeof prepareInspectorSecond;
}
