import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";
import { AutoMovieRenderInspectionPath } from "@automovie/render";

import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";
import { ownInspectorPatterns } from "./ownInspectorPatterns";

/**
 * The edit that gives one path a colour, or takes it back for null. A new
 * colour comes last in the list, where it is over every earlier one.
 */
export function colorInspectorPath(
  props: IColorInspectorPathProps,
): IAutoMovieViewerInspectorEdit {
  const own: string[] = ownInspectorPatterns(
    props.colors.map(
      ({ pattern }: IAutoMovieInspectionColorAssignment): string => pattern,
    ),
    props.path,
  );
  return {
    type: "set",
    field: "inspection.color",
    value: [
      ...props.colors.filter(
        ({ pattern }: IAutoMovieInspectionColorAssignment): boolean =>
          !own.includes(pattern),
      ),
      ...(props.color === null
        ? []
        : [
            {
              pattern: AutoMovieRenderInspectionPath.select(
                props.path,
                !props.alone,
              ),
              color: props.color,
            },
          ]),
    ],
  };
}

interface IColorInspectorPathProps {
  /** The colour overrides now in the request. */
  colors: readonly IAutoMovieInspectionColorAssignment[];

  /** The path. */
  path: string;

  /** sRGB hex colour, or null to take the override back. */
  color: number | null;

  /** Whether what is beneath the path is left out. */
  alone: boolean;
}
