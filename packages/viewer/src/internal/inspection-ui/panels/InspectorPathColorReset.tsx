import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";
import type { JSX } from "react";

import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "../../../inspector/IAutoMovieViewerInspectorPathNode";
import { colorInspectorPath } from "../../inspection/colorInspectorPath";
import { ownInspectorPatterns } from "../../inspection/ownInspectorPatterns";

/** Takes back the colour the request gives a path by its own name. */
export function InspectorPathColorReset(
  props: IInspectorPathColorResetProps,
): JSX.Element | null {
  const { node, request, colors: givenColors, dispatch, ownPatterns }: IInspectorPathColorResetProps =
    props;
  const colors: readonly IAutoMovieInspectionColorAssignment[] =
    givenColors ?? request!.inspection.color;
  const given: boolean =
    ownPatterns !== undefined
      ? ownPatterns.has(node.path)
      : ownInspectorPatterns(
          colors.map(({ pattern }): string => pattern),
          node.path,
        ).length !== 0;
  if (!given) return null;
  return (
    <>
      {" "}
      <button
        type="button"
        title="back to its own colour"
        aria-label={`Give ${node.name === "" ? "(unnamed)" : node.name} back its own colour`}
        onClick={(): void =>
          dispatch({
            type: "edit",
            edits: [
              colorInspectorPath({
                colors,
                path: node.path,
                color: null,
                alone: false,
              }),
            ],
          })
        }
      >
        ↺
      </button>
    </>
  );
}

interface IInspectorPathColorResetProps {
  /** The path. */
  readonly node: IAutoMovieViewerInspectorPathNode;

  /** The request shown (optional when `colors` supplies the colour list). */
  readonly request?: IAutoMovieCapturePlanRequest;

  /** Direct colour assignments slice so rows do not depend on unrelated request fields. */
  readonly colors?: readonly IAutoMovieInspectionColorAssignment[];

  /** Precomputed set of paths with direct color overrides in `request`. */
  readonly ownPatterns?: ReadonlySet<string>;

  /** Where edits go. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
