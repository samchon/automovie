import type { JSX } from "react";

import { InspectorPage } from "../internal/inspection-ui/InspectorPage";
import type { IAutoMovieViewerInspectorProps } from "./IAutoMovieViewerInspectorProps";

/** Mount the inspector for one subject and keep the selected request in sync. */
export function AutoMovieViewerInspectorPage(
  props: IAutoMovieViewerInspectorProps,
): JSX.Element {
  return InspectorPage(props);
}
