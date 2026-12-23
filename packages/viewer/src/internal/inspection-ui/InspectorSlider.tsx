import {
  useRef,
  type JSX,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

import { moveInspectorSlider } from "./moveInspectorSlider";
import { readInspectorSlider } from "./readInspectorSlider";
import { styleInspectorValues } from "./styleInspectorValues";

/**
 * A slider the page draws itself, so what stands beside it can be placed where
 * its thumb goes; a browser does not say how wide its own thumb is.
 */
export function InspectorSlider(props: IInspectorSliderProps): JSX.Element {
  const thumb: RefObject<HTMLSpanElement | null> =
    useRef<HTMLSpanElement>(null);
  const off: boolean = props.last <= 0;
  function press(event: PointerEvent<HTMLDivElement>): void {
    if (off || thumb.current === null) return;
    const track: DOMRect = event.currentTarget.getBoundingClientRect();
    const share: number | null = readInspectorSlider({
      x: event.clientX,
      left: track.left,
      width: track.width,
      thumb: thumb.current.getBoundingClientRect().width,
      rightToLeft: isRightToLeft(event.currentTarget),
    });
    if (share !== null) props.slide(share);
  }
  return (
    <div
      className="am-slider"
      role="slider"
      tabIndex={0}
      aria-label={props.label}
      aria-disabled={off}
      aria-valuemin={0}
      aria-valuemax={props.last}
      aria-valuenow={props.at}
      aria-valuetext={props.text}
      style={styleInspectorValues({ "--am-share": props.share })}
      onPointerDown={(event: PointerEvent<HTMLDivElement>): void => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press(event);
      }}
      onPointerMove={(event: PointerEvent<HTMLDivElement>): void => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          press(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>): void => {
        if (off || event.ctrlKey || event.altKey || event.metaKey) return;
        const next: number | null = moveInspectorSlider({
          key: event.key,
          at: props.at,
          last: props.last,
          step: props.step ?? props.last / 100,
          rightToLeft: isRightToLeft(event.currentTarget),
        });
        if (next === null) return;
        event.preventDefault();
        props.move(next);
      }}
    >
      <span ref={thumb} className="am-thumb" />
    </div>
  );
}

/** Whether an element's text runs from right to left. */
function isRightToLeft(element: Element): boolean {
  return getComputedStyle(element).direction === "rtl";
}

interface IInspectorSliderProps {
  /** Its accessible name. */
  readonly label: string;

  /** Where it is, as a screen reader says it. */
  readonly text: string;

  /** Where it is, from 0 to `last`. */
  readonly at: number;

  /** Its end; zero turns it off. */
  readonly last: number;

  /**
   * What an arrow key moves it by, or null for a slider without steps, where
   * it is a hundredth as in a browser's own.
   */
  readonly step: number | null;

  /** Where the thumb is drawn, from 0 to 1. */
  readonly share: number;

  /** The pointer moved it to a share of the track. */
  readonly slide: (share: number) => void;

  /** A key moved it to a place from 0 to `last`. */
  readonly move: (place: number) => void;
}
