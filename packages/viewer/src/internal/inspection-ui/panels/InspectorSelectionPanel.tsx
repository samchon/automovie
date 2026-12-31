import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";
import { AutoMovieRenderInspectionPath } from "@automovie/render";
import {
  memo,
  useMemo,
  useState,
  type ChangeEvent,
  type Dispatch,
  type JSX,
  type SetStateAction,
} from "react";

import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorPathNode } from "../../../inspector/IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorScene } from "../../../inspector/IAutoMovieViewerInspectorScene";
import { buildInspectorPathTree } from "../../inspection/buildInspectorPathTree";
import { markInspectorPaths } from "../../inspection/markInspectorPaths";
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
      buildInspectorPathTree(facts?.paths ?? []),
    [facts],
  );
  const [filter, setFilter]: [string, Dispatch<SetStateAction<string>>] =
    useState<string>("");
  const needle: string = filter.trim().toLowerCase();
  const kept: ReadonlyMap<IAutoMovieViewerInspectorPathNode, number> = useMemo(
    (): ReadonlyMap<IAutoMovieViewerInspectorPathNode, number> =>
      markInspectorPaths(tree, needle),
    [tree, needle],
  );
  const {
    parts: inspectionParts,
    hide: inspectionHide,
    label: inspectionLabel,
    trail: inspectionTrail,
    color: inspectionColor,
  } = request.inspection;
  // Precompute direct color override path targets once per color-list edit.
  const ownColorPaths: ReadonlySet<string> = useMemo((): ReadonlySet<string> => {
    const owned: Set<string> = new Set();
    for (const { pattern } of inspectionColor) {
      const selection = AutoMovieRenderInspectionPath.readSelection(pattern);
      if (selection !== null) owned.add(selection.path);
    }
    return owned;
  }, [inspectionColor]);
  // Precompute switch operation pattern ownership from only the four switch
  // lists so unrelated edits (such as scrubbing time) neither rebuild the index
  // nor re-render open rows.
  const switchIndex: ReadonlyMap<
    string,
    {
      readonly patterns: string[];
      readonly byPath: ReadonlyMap<string, string[]>;
    }
  > = useMemo(() => {
    const lists: Readonly<Record<string, string[]>> = {
      "inspection.parts": inspectionParts,
      "inspection.hide": inspectionHide,
      "inspection.label": inspectionLabel,
      "inspection.trail": inspectionTrail,
    };
    const map: Map<
      string,
      {
        readonly patterns: string[];
        readonly byPath: ReadonlyMap<string, string[]>;
      }
    > = new Map();
    for (const operation of INSPECTOR_PATH_OPERATIONS) {
      if (operation.kind !== "switch") continue;
      const patterns: string[] = lists[operation.field]!;
      const byPath: Map<string, string[]> = new Map();
      for (const pattern of patterns) {
        const selection = AutoMovieRenderInspectionPath.readSelection(pattern);
        if (selection === null) continue;
        const list: string[] | undefined = byPath.get(selection.path);
        if (list === undefined) byPath.set(selection.path, [pattern]);
        else list.push(pattern);
      }
      map.set(operation.field, { patterns, byPath });
    }
    return map;
  }, [inspectionParts, inspectionHide, inspectionLabel, inspectionTrail]);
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
        colorAssignments={inspectionColor}
        ownColorPaths={ownColorPaths}
        switchIndex={switchIndex}
        {...{ needle, kept, dispatch }}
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
        props.kept.has(node) ? (
          <Row key={node.path} node={node} {...rest} />
        ) : null,
      )}
    </ul>
  );
}

/**
 * One node with its controls and, folded until opened, its children.
 */
const Row = memo(function Row(
  props: IRowsProps & { readonly node: IAutoMovieViewerInspectorPathNode },
): JSX.Element {
  const { node, ...rest }: typeof props = props;
  const {
    needle,
    kept,
    colorAssignments,
    dispatch,
    colorsOf,
    ownColorPaths,
    switchIndex,
  }: IRowsProps = rest;
  const [open, setOpen]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(false);
  const label: string = node.name === "" ? "(unnamed)" : node.name;
  const ownColors: IAutoMovieViewerInspectorScene.IPathColors | null = useMemo(
    (): IAutoMovieViewerInspectorScene.IPathColors | null =>
      colorsOf(node.path),
    [colorsOf, node.path],
  );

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
                prepared={switchIndex.get(operation.field)}
                {...{ operation, node, dispatch }}
              />
            ) : (
              <InspectorPathColor
                key={operation.field}
                colors={ownColors}
                assigned={colorAssignments}
                {...{ operation, node, dispatch }}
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
              aria-label={`${label}, ${kept.get(node)} paths`}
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
              {kept.get(node)}
            </span>
          )}
          <InspectorPathColorReset
            ownPatterns={ownColorPaths}
            colors={colorAssignments}
            {...{ node, dispatch }}
          />
        </span>
      </div>
      {leaf || !expanded ? null : (
        <Nodes {...rest} nodes={node.children} depth={props.depth + 1} />
      )}
    </li>
  );
});

interface IRowsProps {
  /** How many nodes these are beneath. */
  readonly depth: number;

  /** The filter's text in lower case. */
  readonly needle: string;

  /** The nodes the filter keeps, with the number of paths under each. */
  readonly kept: ReadonlyMap<IAutoMovieViewerInspectorPathNode, number>;

  /** Colour assignments list from the request's inspection section. */
  readonly colorAssignments: readonly IAutoMovieInspectionColorAssignment[];

  /** The colours a path has by itself. */
  readonly colorsOf: IAutoMovieViewerInspectorScene.IFacts["colorsOf"];

  /** Precomputed set of paths with direct color overrides in `request`. */
  readonly ownColorPaths: ReadonlySet<string>;

  /** Precomputed per-operation switch pattern ownership for `request`. */
  readonly switchIndex: ReadonlyMap<
    string,
    {
      readonly patterns: string[];
      readonly byPath: ReadonlyMap<string, string[]>;
    }
  >;

  /** Where edits go. */
  readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
