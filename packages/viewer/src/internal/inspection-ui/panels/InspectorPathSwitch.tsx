import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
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
import { ownInspectorPatterns } from "../../inspection/ownInspectorPatterns";
import { readInspectorField } from "../../inspection/readInspectorField";
import { switchInspectorPath } from "../../inspection/switchInspectorPath";
import type { IInspectorPathOperation } from "../IInspectorPathOperation";

/**
 * Puts a path into one of the request's pattern lists and takes it out.
 *
 * It takes the path with everything beneath it, or with Alt held the object at the path alone, so a body can be hidden while its wheels stay. It is ticked when the list names the path itself, and half ticked when only another pattern of the list matches it.
 */
export function InspectorPathSwitch(
  props: IInspectorPathSwitchProps,
): JSX.Element {
  const { operation, node, request, dispatch, prepared }: IInspectorPathSwitchProps =
    props;
  const alone: RefObject<boolean> = useRef<boolean>(false);
  const { field }: typeof operation = operation;
  const patterns: string[] =
    prepared !== undefined
      ? prepared.patterns
      : readInspectorField(request!, field);
  const own: string[] =
    prepared !== undefined
      ? (prepared.byPath.get(node.path) ?? [])
      : ownInspectorPatterns(patterns, node.path);
  const reached: boolean =
    own.length === 0 &&
    patterns.some((pattern: string): boolean =>
      AutoMovieRenderInspectionPath.matches(node.path, pattern),
    );
  return (
    <input
      type="checkbox"
      aria-label={`${operation.label} ${node.name === "" ? "(unnamed)" : node.name}`}
      title={
        reached
          ? "Another pattern of the request already matches this."
          : "With Alt, the object alone without what is beneath it."
      }
      checked={own.length !== 0}
      ref={(input: HTMLInputElement | null): void => {
        if (input !== null) input.indeterminate = reached;
      }}
      onClick={(event: MouseEvent): void => {
        // Nothing sits at a path that only leads to others, so it is never meant alone.
        alone.current = event.altKey && node.drawn;
      }}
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

interface IInspectorPathSwitchProps {
  /** The list the path goes into. */
  readonly operation: Extract<IInspectorPathOperation, { kind: "switch" }>;

  /** The path. */
  readonly node: IAutoMovieViewerInspectorPathNode;

  /** The request shown (optional when `prepared` supplies the list). */
  readonly request?: IAutoMovieCapturePlanRequest;

  /** Precomputed pattern ownership for this switch operation, when held by the panel. */
  readonly prepared?: {
    readonly patterns: string[];
    readonly byPath: ReadonlyMap<string, string[]>;
  };

  /** Where edits go. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
