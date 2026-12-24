/**
 * The place a slider's key moves it to, or null for a key that is not one of a
 * slider's.
 *
 * An arrow moves by one step, a page key by a tenth of the slider in whole
 * steps, and Home and End go to its ends, as the slider pattern of the ARIA
 * practices has it. An arrow to the side points where the slider goes in a page
 * read from right to left too.
 */
export function moveInspectorSlider(
  props: IMoveInspectorSliderProps,
): number | null {
  const { at, last, step }: IMoveInspectorSliderProps = props;
  const page: number = Math.max(step, Math.round(last / 10 / step) * step);
  const side: number = props.rightToLeft ? -step : step;
  const moved: Readonly<Record<string, number>> = {
    ArrowRight: at + side,
    ArrowLeft: at - side,
    ArrowUp: at + step,
    ArrowDown: at - step,
    PageUp: at + page,
    PageDown: at - page,
    Home: 0,
    End: last,
  };
  const next: number | undefined = Object.hasOwn(moved, props.key)
    ? moved[props.key]
    : undefined;
  return next === undefined ? null : Math.min(last, Math.max(0, next));
}

interface IMoveInspectorSliderProps {
  /** `KeyboardEvent.key`. */
  readonly key: string;

  /** Where the slider is. */
  readonly at: number;

  /** Its end; it begins at 0. */
  readonly last: number;

  /** The least distance it moves by, above zero. */
  readonly step: number;

  /** Whether the page is read from right to left. */
  readonly rightToLeft: boolean;
}
