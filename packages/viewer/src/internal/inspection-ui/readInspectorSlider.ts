/**
 * The share of a slider that a press lies at, from 0 to 1, or null when the
 * thumb leaves it no way to move.
 *
 * The thumb stays inside the track, so its centre runs from half its width to
 * the track's width less that. The style sheet places the thumb and the event
 * ticks by the same rule.
 *
 * @param props The press and the drawn slider, all in CSS pixels.
 */
export function readInspectorSlider(
  props: IReadInspectorSliderProps,
): number | null {
  const way: number = props.width - props.thumb;
  if (way <= 0) return null;
  const across: number = props.rightToLeft
    ? props.left + props.width - props.x
    : props.x - props.left;
  return Math.min(1, Math.max(0, (across - props.thumb / 2) / way));
}

interface IReadInspectorSliderProps {
  /** Where the press is, from the window's left edge. */
  readonly x: number;

  /** The track's left edge. */
  readonly left: number;

  /** The track's width. */
  readonly width: number;

  /** The thumb's width. */
  readonly thumb: number;

  /** Whether the page is read from right to left, so the slider begins there. */
  readonly rightToLeft: boolean;
}
