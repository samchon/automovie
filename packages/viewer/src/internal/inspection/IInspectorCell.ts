import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * One picture of the canvas: a view of the request in one of its passes, with
 * its place and what was last drawn there.
 */
export interface IInspectorCell {
  /** The view's text. */
  readonly view: string;

  /** Index of the view in the request, which has cameras of its own. */
  readonly order: number;

  /** Id of the pass. */
  readonly pass: string;

  /** CSS pixels from the canvas's left edge. */
  readonly left: number;

  /** CSS pixels from the canvas's top edge. */
  readonly top: number;

  /** The same corner in device pixels. */
  readonly corner: { readonly x: number; readonly y: number };

  /** The layers of a transition held for this picture. */
  readonly transition: IInspectorTransition;

  /** Whether it has the delivery's samples or is getting them. */
  refined: boolean;

  /** Why it could not be drawn beside the others, or null. */
  error: string | null;

  /** Paths of the drawn bodies that its pass has no picture of. */
  undrawn: readonly string[];

  /** The legend and the labels of the paused picture, or null. */
  written: IInspectorCellText | null;
}

/** What the text of a picture says. */
interface IInspectorCellText {
  /** Its legend with that of its witnesses. */
  readonly legend: readonly IAutoMovieInspectionLegendEntry[];

  /** Its labels, in CSS pixels from the picture's own corner. */
  readonly labels: IAutoMovieViewerInspectorScene.ILabels;
}
