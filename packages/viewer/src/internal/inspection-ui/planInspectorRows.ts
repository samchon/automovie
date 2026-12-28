import { prepareInspectorRowOffsets } from "./prepareInspectorRowOffsets";
import { selectInspectorRows } from "./selectInspectorRows";

/**
 * Choose the rows of a long list to draw: those in view and one view before and
 * after.
 *
 * A row not measured yet counts as high as the mean of the measured ones, or as
 * the whole view while none is, so the first drawing is small and measures the
 * next. With an anchor, the row that was at the top of the view stays there,
 * whatever was added before it or measured since.
 *
 * @param props Row heights and what of the list is in view.
 * @returns The rows, the space of the others and where the view starts.
 */
export function planInspectorRows(
  props: IPlanInspectorRowsProps,
): IPlanInspectorRowsResult {
  const { heights, top, view, anchor } = props;
  const offsets: Float64Array = prepareInspectorRowOffsets(heights, view);
  return selectInspectorRows(offsets, top, view, anchor);
}

/** A row and how far into it the view starts. */
interface IAnchor {
  /** The row's place in the list. */
  readonly index: number;

  /** Distance from the row's start to the view's, CSS pixels. */
  readonly within: number;
}

interface IPlanInspectorRowsProps {
  /** Height of each row in CSS pixels, undefined before it is measured. */
  readonly heights: readonly (number | undefined)[];

  /** Where the view starts in the list, CSS pixels. */
  readonly top: number;

  /** Height of the view, CSS pixels. */
  readonly view: number;

  /** What to keep at the top of the view in place of `top`, or null. */
  readonly anchor: IAnchor | null;
}

interface IPlanInspectorRowsResult {
  /** First row drawn. */
  readonly first: number;

  /** One past the last row drawn. */
  readonly end: number;

  /** Space of the rows before those drawn, CSS pixels. */
  readonly before: number;

  /** Space of the rows after those drawn, CSS pixels. */
  readonly after: number;

  /** Where the view starts in the list planned, CSS pixels. */
  readonly top: number;

  /** The row at the top of the view, or null while the list's start is. */
  readonly anchor: IAnchor | null;
}
