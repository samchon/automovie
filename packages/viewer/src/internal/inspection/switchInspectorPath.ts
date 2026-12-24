import { AutoMovieRenderInspectionPath } from "@automovie/render";

import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";
import { ownInspectorPatterns } from "./ownInspectorPatterns";

/**
 * The edits that put one path into a pattern list or take it out. Turning it
 * off removes every pattern of the list that names the path itself; a pattern
 * that only matches it stays.
 */
export function switchInspectorPath(
  props: ISwitchInspectorPathProps,
): IAutoMovieViewerInspectorEdit[] {
  const { field, path }: ISwitchInspectorPathProps = props;
  return props.on
    ? [
        {
          type: "add",
          field,
          item: AutoMovieRenderInspectionPath.select(path, !props.alone),
        },
      ]
    : ownInspectorPatterns(props.patterns, path).map(
        (item: string): IAutoMovieViewerInspectorEdit => ({
          type: "remove",
          field,
          item,
        }),
      );
}

interface ISwitchInspectorPathProps {
  /** The pattern list edited. */
  field:
    | "inspection.parts"
    | "inspection.hide"
    | "inspection.label"
    | "inspection.trail";

  /** The patterns now in the list. */
  patterns: readonly string[];

  /** The path. */
  path: string;

  /** Whether the path is put in. */
  on: boolean;

  /** Whether what is beneath the path is left out. */
  alone: boolean;
}
