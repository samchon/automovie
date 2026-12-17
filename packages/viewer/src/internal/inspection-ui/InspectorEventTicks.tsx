import type { IAutoMovieActionEvent } from "@automovie/interface";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type NamedExoticComponent,
  type RefObject,
} from "react";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IInspectorEventTick } from "../inspection/IInspectorEventTick";
import { groupInspectorEvents } from "../inspection/groupInspectorEvents";
import { readInspectorEventTime } from "../inspection/readInspectorEventTime";

/**
 * The action events under the time slider, one button at each event's second.
 *
 * A button pauses, seeks to the frame nearest to its event and dispatches the second as the slider does. Events closer than a button is wide share one, which lists them all. The strip never reads the playhead's second, and it is memoized, so playing frames and the play button leave it as it is.
 */
export const InspectorEventTicks: NamedExoticComponent<IInspectorEventTicksProps> =
  memo(function InspectorEventTicks(props: IInspectorEventTicksProps): JSX.Element {
    const { events, durationSeconds, fps }: IInspectorEventTicksProps = props;
    const strip: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState<number>(0);
    useEffect((): (() => void) | undefined => {
      if (strip.current === null || typeof ResizeObserver === "undefined")
        return undefined;
      const observer: ResizeObserver = new ResizeObserver(
        (entries: ResizeObserverEntry[]): void =>
          setWidth(entries[0]?.contentRect.width ?? 0),
      );
      observer.observe(strip.current);
      return (): void => observer.disconnect();
    }, []);
    const ticks: IInspectorEventTick[] = useMemo(
      (): IInspectorEventTick[] =>
        groupInspectorEvents(
          events,
          width > 0 ? (TICK_WIDTH * durationSeconds) / width : 0,
        ),
      [events, durationSeconds, width],
    );
    return (
      <div
        style={{ height: 14, padding: `0 ${THUMB_WIDTH / 2}px` }}
      >
        <div
          ref={strip}
          role="group"
          aria-label="Action events"
          style={{ position: "relative", height: "100%" }}
        >
          {ticks.map(
            ({ seconds, labels }: IInspectorEventTick): JSX.Element => (
              <button
                key={seconds}
                type="button"
                title={labels.join("\n")}
                aria-label={labels.join(", ")}
                style={{
                  position: "absolute",
                  left: `${durationSeconds > 0 ? (seconds / durationSeconds) * 100 : 0}%`,
                  width: TICK_WIDTH,
                  height: "100%",
                  marginLeft: -TICK_WIDTH / 2,
                  padding: 0,
                  border: "1px solid #666",
                  borderRadius: 2,
                  // A shared tick is filled, so it reads without colour.
                  background: labels.length === 1 ? "#fff" : "#666",
                  cursor: "pointer",
                }}
                onClick={(): void => {
                  props.playhead.pause();
                  props.playhead.seek(
                    readInspectorEventTime(seconds, durationSeconds, fps),
                  );
                  props.dispatch({
                    type: "time",
                    seconds: props.playhead.getSnapshot().seconds,
                  });
                }}
              />
            ),
          )}
        </div>
      </div>
    );
  });

interface IInspectorEventTicksProps {
  /**
   * The events shown, in film order.
   */
  events: readonly IAutoMovieActionEvent[];

  /**
   * The subject's duration in seconds, the slider's length.
   */
  durationSeconds: number;

  /**
   * The subject's frames per second.
   */
  fps: number;

  /**
   * The playhead sought.
   */
  playhead: AutoMovieViewerInspectorPlayhead;

  /**
   * Where the sought second goes.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}

/**
 * Width in pixels of one tick, and so the least distance between two.
 */
const TICK_WIDTH: number = 8;

/**
 * Width in pixels of a range slider's thumb. Its centre stops half of it inside either end of the slider, and so do the ticks.
 */
const THUMB_WIDTH: number = 16;
