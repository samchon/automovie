import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import {
  useMemo,
  useState,
  type ChangeEvent,
  type Dispatch,
  type JSX,
  type SetStateAction,
} from "react";

import { AutoMovieViewerInspector } from "../../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorPathNode } from "../../../inspector/IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorPathOperation } from "../IInspectorPathOperation";
import { INSPECTOR_PATH_OPERATIONS } from "../INSPECTOR_PATH_OPERATIONS";
import { styleInspectorValues } from "../styleInspectorValues";
import { InspectorPathColor } from "./InspectorPathColor";
import { InspectorPathColorReset } from "./InspectorPathColorReset";
import { InspectorPathSwitch } from "./InspectorPathSwitch";

/**
 * Selection: the subject's identity paths as a tree, with one column for each operation on a path.
 *
 * A header names the columns. Each node's controls edit the request for that path itself, whatever its name holds; a pattern typed in the address that matches the node half ticks it and stays in the request. A path that several objects share says how many, since its controls take them all.
 *
 * A node with children is folded until opened, with the number of paths under it, so a figure's dozens of bones do not fill the panel. Its disclosure button, between the controls and the name, opens and folds it and states whether it is open; it sits beside the controls, never around them, so no control is nested in another. The filter keeps the nodes whose path contains the typed text, with their ancestors, and opens them; while it does, their disclosure buttons are disabled.
 */
export function InspectorSelectionPanel(
  props: IInspectorSelectionPanelProps,
): JSX.Element {
  const { facts, request, dispatch }: IAutoMovieViewerInspectorPanel.IContext =
    props.context;
  const tree: IAutoMovieViewerInspectorPathNode[] = useMemo(
    (): IAutoMovieViewerInspectorPathNode[] =>
      AutoMovieViewerInspector.buildPathTree(facts?.paths ?? []),
    [facts],
  );
  const [filter, setFilter]: [string, Dispatch<SetStateAction<string>>] =
    useState<string>("");
  const needle: string = filter.trim().toLowerCase();
  return (
    <div
      style={styleInspectorValues({
        "--am-columns": INSPECTOR_PATH_OPERATIONS.length,
      })}
    >
      <input
        type="search"
        className="am-search am-gap"
        aria-label="Filter paths"
        placeholder="Filter paths"
        value={filter}
        onChange={(event: ChangeEvent<HTMLInputElement>): void =>
          setFilter(event.target.value)
        }
      />
      <div aria-hidden="true" className="am-row am-head">
        {INSPECTOR_PATH_OPERATIONS.map(
          ({ field, label }: IInspectorPathOperation): JSX.Element => (
            <span key={field} className="am-column">
              {label}
            </span>
          ),
        )}
        <span>Path</span>
      </div>
      <Nodes
        nodes={tree}
        depth={0}
        colorsOf={facts?.colorsOf ?? COLOURLESS}
        {...{ needle, request, dispatch }}
      />
    </div>
  );
}

interface IInspectorSelectionPanelProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}

/** No path has a colour before the subject is ready. */
const COLOURLESS: IAutoMovieViewerInspectorScene.IFacts["colorsOf"] =
  (): null => null;

/**
 * Whether a node or any node under it matches the filter.
 */
function shown(
  node: IAutoMovieViewerInspectorPathNode,
  needle: string,
): boolean {
  return (
    needle === "" ||
    node.path.toLowerCase().includes(needle) ||
    node.children.some((child: IAutoMovieViewerInspectorPathNode): boolean =>
      shown(child, needle),
    )
  );
}

/**
 * The number of paths under a node.
 */
function count(node: IAutoMovieViewerInspectorPathNode): number {
  return node.children.reduce(
    (sum: number, child: IAutoMovieViewerInspectorPathNode): number =>
      sum + 1 + count(child),
    0,
  );
}

/** The nodes at one place of the tree that the filter keeps. */
function Nodes(
  props: IRowsProps & {
    readonly nodes: readonly IAutoMovieViewerInspectorPathNode[];
  },
): JSX.Element {
  const { nodes, ...rest }: typeof props = props;
  return (
    <ul className="am-plain">
      {nodes.map((node: IAutoMovieViewerInspectorPathNode): JSX.Element | null =>
        shown(node, props.needle) ? (
          <Row key={node.path} node={node} {...rest} />
        ) : null,
      )}
    </ul>
  );
}

/**
 * One node with its controls and, folded until opened, its children.
 */
function Row(
  props: IRowsProps & { readonly node: IAutoMovieViewerInspectorPathNode },
): JSX.Element {
  const { node, ...rest }: typeof props = props;
  const { needle, request, dispatch }: IRowsProps = rest;
  const [open, setOpen]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(false);
  const label: string = node.name === "" ? "(unnamed)" : node.name;

  // A filter opens every node it keeps, so the matches are seen.
  const expanded: boolean = open || needle !== "";
  const leaf: boolean = node.children.length === 0;
  return (
    <li>
      <div className="am-row">
        {INSPECTOR_PATH_OPERATIONS.map(
          (operation: IInspectorPathOperation): JSX.Element =>
            operation.kind === "switch" ? (
              <InspectorPathSwitch
                key={operation.field}
                {...{ operation, node, request, dispatch }}
              />
            ) : (
              <InspectorPathColor
                key={operation.field}
                colors={props.colorsOf(node.path)}
                {...{ operation, node, request, dispatch }}
              />
            ),
        )}
        <span
          className="am-name"
          style={styleInspectorValues({ "--am-depth": props.depth })}
        >
          {leaf ? (
            // It keeps the button's width, so the names stay aligned.
            <span className="am-disclosure" />
          ) : (
            <button
              type="button"
              className="am-disclosure"
              aria-expanded={expanded}
              aria-label={`${label}, ${count(node)} paths`}
              title={needle === "" ? undefined : "Opened by the filter"}
              disabled={needle !== ""}
              onClick={(): void => setOpen(!open)}
            >
              {expanded ? "▾" : "▸"}
            </button>
          )}
          <span className="am-path" data-drawn={node.drawn ? "" : undefined}>
            {label}
            {node.objects > 1 ? ` (${node.objects} objects)` : null}
          </span>
          {leaf ? null : (
            <span aria-hidden="true" className="am-muted">
              {" "}
              {count(node)}
            </span>
          )}
          <InspectorPathColorReset {...{ node, request, dispatch }} />
        </span>
      </div>
      {leaf || !expanded ? null : (
        <Nodes {...rest} nodes={node.children} depth={props.depth + 1} />
      )}
    </li>
  );
}

interface IRowsProps {
  /** How many nodes these are beneath. */
  readonly depth: number;

  /** The filter's text in lower case. */
  readonly needle: string;

  /** The request shown. */
  readonly request: IAutoMovieCapturePlanRequest;

  /** The colours a path has by itself. */
  readonly colorsOf: IAutoMovieViewerInspectorScene.IFacts["colorsOf"];

  /** Where edits go. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
