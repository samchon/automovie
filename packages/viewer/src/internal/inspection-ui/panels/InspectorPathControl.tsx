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
import { colorInspectorPath } from "../../inspection/colorInspectorPath";
import { ownInspectorPatterns } from "../../inspection/ownInspectorPatterns";
import { readInspectorField } from "../../inspection/readInspectorField";
import { switchInspectorPath } from "../../inspection/switchInspectorPath";
import type { IInspectorPathOperation } from "../IInspectorPathOperation";

/**
 * The control of one operation on one path: a checkbox for a pattern list, a colour field with its clear button for the overrides.
 *
 * It takes the path with everything beneath it, or with Alt held the object at the path alone, so a body can be hidden while its wheels stay. A checkbox is ticked when the list names the path itself, and half ticked when only another pattern of the list matches it.
 */
export function InspectorPathControl(props: IProps): JSX.Element {
  const { operation, node, request, dispatch }: IProps = props;
  const alone: RefObject<boolean> = useRef<boolean>(false);
  const name: string = node.name === "" ? "(unnamed)" : node.name;
  function press(event: MouseEvent): void {
    // Nothing sits at a path that only leads to others, so it is never meant alone.
    alone.current = event.altKey && node.drawn;
  }

  if (operation.kind === "switch") {
    const { field }: typeof operation = operation;
    const patterns: string[] = readInspectorField(request, field);
    const own: string[] = ownInspectorPatterns(patterns, node.path);
    const reached: boolean =
      own.length === 0 &&
      patterns.some((pattern: string): boolean =>
        AutoMovieRenderInspectionPath.matches(node.path, pattern),
      );
    return (
      <input
        type="checkbox"
        aria-label={`${operation.label} ${name}`}
        title={
          reached
            ? "Another pattern of the request already matches this."
            : "With Alt, the object alone without what is beneath it."
        }
        checked={own.length !== 0}
        ref={(input: HTMLInputElement | null): void => {
          if (input !== null) input.indeterminate = reached;
        }}
        style={{ width: props.width - 8, margin: "0 4px" }}
        onClick={press}
        onChange={(event: ChangeEvent<HTMLInputElement>): void =>
          dispatch({
            type: "edit",
            edits: switchInspectorPath({
              ...{ field, patterns, path: node.path },
              on: event.target.checked,
              alone: alone.current,
            }),
          })
        }
      />
    );
  }

  const colors: IAutoMovieInspectionColorAssignment[] = readInspectorField(
    request,
    operation.field,
  );
  // The last override of a path is over the earlier ones.
  const own: string | undefined = ownInspectorPatterns(
    colors.map(({ pattern }): string => pattern),
    node.path,
  ).at(-1);
  const color: IAutoMovieInspectionColorAssignment | undefined = colors.find(
    ({ pattern }): boolean => pattern === own,
  );
  function paint(next: number | null): void {
    dispatch({
      type: "edit",
      edits: [
        colorInspectorPath({
          ...{ colors, path: node.path },
          color: next,
          alone: alone.current,
        }),
      ],
    });
  }
  return (
    <>
      <input
        type="color"
        aria-label={`${operation.label} ${name}`}
        value={`#${(color?.color ?? 0x808080).toString(16).padStart(6, "0")}`}
        style={{ width: props.width - 4, height: 16, padding: 0, border: 0 }}
        onClick={press}
        onChange={(event: ChangeEvent<HTMLInputElement>): void =>
          paint(Number.parseInt(event.target.value.slice(1), 16))
        }
      />
      {color === undefined ? null : (
        <button
          type="button"
          aria-label={`clear the colour of ${name}`}
          onClick={(): void => paint(null)}
        >
          x
        </button>
      )}
    </>
  );
}

interface IProps {
  /** What the control does to the path. */
  operation: IInspectorPathOperation;

  /** The path. */
  node: IAutoMovieViewerInspectorPathNode;

  /** The request shown. */
  request: IAutoMovieCapturePlanRequest;

  /** The column's width, pixels. */
  width: number;

  /** Where edits go. */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
