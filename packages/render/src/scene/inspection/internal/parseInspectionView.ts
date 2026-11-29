import type {
  IAutoMovieInspectionView,
  IAutoMovieResult,
} from "@automovie/interface";

import { readInspectionView } from "./readInspectionView";

/*
 * Read one inspection view from its text, the form a page address, a command
 * line and a capture plan all write. `readInspectionView` owns the grammar and
 * its forms.
 *
 * It throws an `Error` carrying `readInspectionView`'s reason when the text is
 * not a view.
 *
 * ```ts
 * const view = parseInspectionView("front@ortho");
 * ```
 */
export function parseInspectionView(text: string): IAutoMovieInspectionView {
  const read: IAutoMovieResult<IAutoMovieInspectionView> =
    readInspectionView(text);
  if (!read.success) throw new Error(read.reason);
  return read.value;
}
