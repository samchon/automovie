import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";
import { AutoMovieRenderInspectionPath } from "@automovie/render";
import {
  useRef,
  type ChangeEvent,
  type JSX,
  type MouseEvent,
  type RefObject,
} from "react";

import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "../../../inspector/IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import { colorInspectorPath } from "../../inspection/colorInspectorPath";
import { readInspectorField } from "../../inspection/readInspectorField";
import type { IInspectorPathOperation } from "../IInspectorPathOperation";
import { describeInspectorColors } from "../describeInspectorColors";
import { divideInspectorColors } from "../divideInspectorColors";
import { formatInspectorColor } from "../formatInspectorColor";

/**
 * The colour a path has, and a field to give it another: the request's colour
 * for it with a dot, or else its own. A path of several colours shows them
 * side by side, and the field opens at the first.
 *
 * A new colour takes the path with everything beneath it, or with Alt held the
 * object at the path alone. A path without a surface has no field.
 */
export function InspectorPathColor(
  props: IInspectorPathColorProps,
): JSX.Element {
  const { operation, node, request, assigned: givenAssigned, dispatch }: IInspectorPathColorProps =
    props;
  const alone: RefObject<boolean> = useRef<boolean>(false);
  const assigned: readonly IAutoMovieInspectionColorAssignment[] =
    givenAssigned ?? readInspectorField(request!, operation.field);
  // The last pattern that matches is over the earlier ones, as in the picture.
  let given: IAutoMovieInspectionColorAssignment | undefined;
  for (let i: number = assigned.length - 1; i >= 0; --i) {
    const entry: IAutoMovieInspectionColorAssignment = assigned[i]!;
    if (AutoMovieRenderInspectionPath.matches(node.path, entry.pattern)) {
      given = entry;
      break;
    }
  }
  if (props.colors === null && given === undefined) return <span />;
  const shown: IAutoMovieViewerInspectorScene.IPathColors =
    given === undefined
      ? props.colors!
      : { colors: [given.color], textured: false };
  const text: string = `${given === undefined ? "its own" : "given by the request"}: ${describeInspectorColors(shown)}`;
  return (
    <span
      className="am-swatch"
      title={text}
      data-override={given === undefined ? undefined : ""}
      data-unread={shown.colors.length === 0 ? "" : undefined}
      style={divideInspectorColors(shown.colors)}
    >
      <input
        type="color"
        aria-label={`${operation.label} ${node.name === "" ? "(unnamed)" : node.name}, ${text}`}
        value={formatInspectorColor(shown.colors[0] ?? 0)}
        onClick={(event: MouseEvent): void => {
          alone.current = event.altKey && node.drawn;
        }}
        onChange={(event: ChangeEvent<HTMLInputElement>): void =>
          dispatch({
            type: "edit",
            edits: [
              colorInspectorPath({
                colors: assigned,
                path: node.path,
                color: Number.parseInt(event.target.value.slice(1), 16),
                alone: alone.current,
              }),
            ],
          })
        }
      />
    </span>
  );
}

interface IInspectorPathColorProps {
  /** The list the colour goes into. */
  readonly operation: Extract<IInspectorPathOperation, { kind: "color" }>;

  /** The path. */
  readonly node: IAutoMovieViewerInspectorPathNode;

  /** The colours the path has by itself, or null without a surface. */
  readonly colors: IAutoMovieViewerInspectorScene.IPathColors | null;

  /** The request shown (optional when `assigned` supplies the colour list). */
  readonly request?: IAutoMovieCapturePlanRequest;

  /** Direct colour assignments slice so rows do not depend on unrelated request fields. */
  readonly assigned?: readonly IAutoMovieInspectionColorAssignment[];

  /** Where edits go. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
