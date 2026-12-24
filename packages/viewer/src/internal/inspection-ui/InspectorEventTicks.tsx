import type { IAutoMovieRenderDrawScene } from "@automovie/render";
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
import { styleInspectorValues } from "./styleInspectorValues";

/**
 * The subject's events under the time slider, one button at each event's second.
 *
 * A button pauses, seeks to the frame nearest to its event and dispatches the second as the slider does. Events closer than a button is wide share one, which lists them all. The strip is as long as the way of the thumb's centre, so a tick stands where the thumb goes at its second. It never reads the playhead's second, and it is memoized, so playing frames and the play button leave it as it is.
 */
export const InspectorEventTicks: NamedExoticComponent<IInspectorEventTicksProps> =
  memo(function InspectorEventTicks(
    props: IInspectorEventTicksProps,
  ): JSX.Element {
    const { events, durationSeconds, fps }: IInspectorEventTicksProps = props;
    const strip: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
    const size: RefObject<HTMLSpanElement | null> = useRef<HTMLSpanElement>(null);
    // The width of a tick as a share of the strip; both follow the page's style.
    const [share, setShare] = useState<number>(0);
    useEffect((): (() => void) | undefined => {
      const [line, tick]: (HTMLElement | null)[] = [strip.current, size.current];
      if (
        line === null || tick === null || typeof ResizeObserver === "undefined"
      )
        return undefined;
      const observer: ResizeObserver = new ResizeObserver((): void => {
        const width: number = line.getBoundingClientRect().width;
        setShare(width > 0 ? tick.getBoundingClientRect().width / width : 0);
      });
      observer.observe(line);
      observer.observe(tick);
      return (): void => observer.disconnect();
    }, []);
    const ticks: IInspectorEventTick[] = useMemo(
      (): IInspectorEventTick[] =>
        groupInspectorEvents(events, share * durationSeconds),
      [events, durationSeconds, share],
    );
    return (
      <div
        ref={strip}
        className="am-ticks"
        role="group"
        aria-label="Events"
      >
        <span ref={size} className="am-tick-size" />
        {ticks.map(
          ({ seconds, labels }: IInspectorEventTick): JSX.Element => (
            <button
              key={seconds}
              type="button"
              className="am-tick"
              // A shared tick is filled, so it reads without colour.
              data-shared={labels.length === 1 ? undefined : ""}
              title={labels.join("\n")}
              aria-label={labels.join(", ")}
              style={styleInspectorValues({
                "--am-share":
                  durationSeconds > 0 ? seconds / durationSeconds : 0,
              })}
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
    );
  });

interface IInspectorEventTicksProps {
  /**
   * The events shown, by second.
   */
  events: readonly IAutoMovieRenderDrawScene.IEvent[];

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
