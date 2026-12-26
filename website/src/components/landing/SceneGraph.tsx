"use client";

import {
  type Dispatch,
  type ReactElement,
  type SetStateAction,
  useState,
} from "react";

import type { ILandingFilm } from "../../landing/ILandingFilm";

/** Trace the brief through the screenplay and let the reader omit one beat in the example. */
export function SceneGraph(props: { film: ILandingFilm }): ReactElement {
  const { film }: { film: ILandingFilm } = props;
  const [broken, setBroken]: [boolean, Dispatch<SetStateAction<boolean>>] =
    useState<boolean>(false);
  const [hovered, setHovered]: [
    string | null,
    Dispatch<SetStateAction<string | null>>,
  ] = useState<string | null>(null);
  const [focused, setFocused]: [
    string | null,
    Dispatch<SetStateAction<string | null>>,
  ] = useState<string | null>(null);
  const focus: string | null = hovered ?? focused;
  const last: string = film.beats.at(-1)!.anchor;
  const owner: ILandingFilm["modules"][number] | undefined = film.modules.find(
    (m: ILandingFilm["modules"][number]): boolean => m.beats.includes(last),
  );

  // Columns of rows, each row's middle at an even spacing.
  const rows: number = Math.max(film.beats.length, film.decisions.length);
  function middle(
    index: number,
    count: number,
  ): number {
    return (rows - 1) / 2 + index - (count - 1) / 2;
  }
  const nodes: INode[] = [
    ...film.decisions.map(
      (label: string, i: number): INode => ({
        id: `brief:${label}`,
        column: 0,
        row: middle(i, film.decisions.length),
        label,
      }),
    ),
    ...film.beats.map(
      (beat: ILandingFilm.IBeat, i: number): INode => ({
        id: beat.anchor,
        column: 1,
        row: middle(i, film.beats.length),
        label: `#${beat.anchor}`,
      }),
    ),
    ...film.modules.map(
      (module: ILandingFilm["modules"][number], i: number): INode => ({
        id: `code:${module.file}`,
        column: 2,
        row: middle(i * 2, film.modules.length * 2 - 1),
        label: module.file.split("/").at(-1)!,
      }),
    ),
    { id: "film", column: 3, row: (rows - 1) / 2, label: "round.ts" },
  ];
  const edges: IEdge[] = [
    ...film.beats.flatMap((beat: ILandingFilm.IBeat): IEdge[] =>
      beat.cites.map(
        (label: string): IEdge => ({ from: beat.anchor, to: `brief:${label}` }),
      ),
    ),
    ...film.modules.flatMap(
      (module: ILandingFilm["modules"][number]): IEdge[] =>
        module.beats
          .filter(
            (anchor: string): boolean =>
              !(broken && module === owner && anchor === last),
          )
          .map(
            (anchor: string): IEdge => ({
              from: `code:${module.file}`,
              to: anchor,
            }),
          ),
    ),
    ...film.modules.map(
      (module: ILandingFilm["modules"][number]): IEdge => ({
        from: "film", to: `code:${module.file}`,
      }),
    ),
  ];
  const staged: Set<string> = new Set(
    edges.filter((edge: IEdge): boolean => edge.from.startsWith("code:"))
      .map((edge: IEdge): string => edge.to),
  );
  const lit: Set<string> =
    focus === null ? new Set<string>() : reach(focus, edges);
  function x(column: number): number {
    return 24 + column * 196;
  }
  function y(row: number): number {
    return 48 + row * 56;
  }
  function find(id: string): INode {
    return nodes.find((n: INode): boolean => n.id === id)!;
  }

  return (
    <div className="am-graph">
      <figure className="am-graph-figure">
        <svg
          viewBox={`0 0 760 ${y(rows - 1) + 28}`}
          role="group"
          aria-labelledby="am-graph-title"
          aria-describedby="am-graph-desc"
        >
          <title id="am-graph-title">How the screenplay becomes a scene</title>
          <desc id="am-graph-desc">
            {film.beats
              .map(
                (beat: ILandingFilm.IBeat): string =>
                  `Beat ${beat.anchor} cites ${beat.cites.join(" and ")}.`,
              )
              .join(" ")}{" "}
            {film.modules
              .map(
                (module: ILandingFilm["modules"][number]): string =>
                  `${module.file} stages ${module.beats
                    .filter(
                      (a: string): boolean =>
                        !(broken && module === owner && a === last),
                    )
                    .join(", ")}.`,
              )
              .join(" ")}{" "}
            The film assembles both scene modules.
            {broken ? ` No module plays beat ${last}.` : ""}
          </desc>
          {["Brief", "Screenplay", "Code", "Film"].map(
            (name: string, column: number): ReactElement => (
              <text key={name} x={x(column)} y={14} className="am-graph-column">
                {name}
              </text>
            ),
          )}
          {edges.map((edge: IEdge): ReactElement => {
            const a: INode = find(edge.from);
            const b: INode = find(edge.to);
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={`M${x(a.column) - 6} ${y(a.row)} C ${x(a.column) - 90} ${y(a.row)}, ${x(b.column) + 90} ${y(b.row)}, ${x(b.column) + 6} ${y(b.row)}`}
                className="am-graph-edge"
                data-on={lit.has(edge.from) && lit.has(edge.to)}
              />
            );
          })}
          {nodes.map(
            (node: INode): ReactElement => (
              <g
                key={node.id}
                className="am-graph-node"
                role="group"
                aria-label={node.label}
                tabIndex={0}
                data-on={lit.has(node.id)}
                data-missing={broken && node.id === last}
                onMouseEnter={(): void => setHovered(node.id)}
                onMouseLeave={(): void => setHovered(null)}
                onFocus={(): void => {
                  setHovered(null);
                  setFocused(node.id);
                }}
                onBlur={(): void => setFocused(null)}
              >
                <circle cx={x(node.column)} cy={y(node.row)} r={7} />
                <text x={x(node.column) + 12} y={y(node.row) + 4}>
                  {node.label}
                </text>
              </g>
            ),
          )}
        </svg>
      </figure>
      <div className="am-graph-side">
        <button
          type="button"
          className="am-graph-switch"
          aria-pressed={broken}
          onClick={(): void => setBroken(!broken)}
        >
          {broken
            ? `Restore beat #${last}`
            : `Omit beat #${last}`}
        </button>
        <pre className="am-terminal" data-failed={broken} aria-live="polite">
          {`${staged.size} of ${film.beats.length} beats staged`}
          {broken && `\nMissing scene action for #${last}`}
        </pre>
        <p className="am-graph-passage" aria-live="polite">
          {passage(film, focus, broken, last)}
        </p>
      </div>
    </div>
  );
}

/** One node of the graph. */
interface INode {
  /** Its key among the nodes and edges. */
  id: string;

  /** Its column: brief, screenplay, code or film. */
  column: number;

  /** Its row, from the top; a fraction centres it. */
  row: number;

  /** What it shows. */
  label: string;
}

/** One dependency in the scene. */
interface IEdge {
  /** The citing node's id. */
  from: string;

  /** The cited node's id. */
  to: string;
}

/** Every node a node depends on or is depended on by, itself included. */
function reach(start: string, edges: IEdge[]): Set<string> {
  const out: Set<string> = new Set<string>([start]);
  for (const direction of ["down", "up"] as const) {
    const queue: string[] = [start];
    while (queue.length !== 0) {
      const id: string = queue.pop()!;
      for (const edge of edges) {
        const next: string | null =
          direction === "down"
            ? edge.from === id
              ? edge.to
              : null
            : edge.to === id
              ? edge.from
              : null;
        if (next !== null && !out.has(next)) {
          out.add(next);
          queue.push(next);
        }
      }
    }
  }
  return out;
}

/** Describe the highlighted decision, beat, module or film. */
function passage(
  film: ILandingFilm,
  focus: string | null,
  broken: boolean,
  last: string,
): string {
  if (focus === null)
    return "Point at a node or use Tab to see which part of the scene it shapes.";
  if (focus === "film")
    return broken
      ? `The scene ends before #${last}.`
      : `round.ts plays all ${film.beats.length} beats in order.`;
  if (focus.startsWith("brief:")) {
    const decision: string = focus.slice("brief:".length);
    const beats: string[] = film.beats
      .filter((b: ILandingFilm.IBeat): boolean => b.cites.includes(decision))
      .map((b: ILandingFilm.IBeat): string => `#${b.anchor}`);
    return `${decision} shapes ${beats.join(", ")}.`;
  }
  if (focus.startsWith("code:")) {
    const file: string = focus.slice("code:".length);
    const module: ILandingFilm["modules"][number] | undefined = film.modules.find(
      (entry: ILandingFilm["modules"][number]): boolean => entry.file === file,
    );
    return film.beats
      .filter(({ anchor }: ILandingFilm.IBeat): boolean =>
        module?.beats.includes(anchor) === true && !(broken && anchor === last),
      )
      .map(({ anchor, text }: ILandingFilm.IBeat): string => `#${anchor}: ${text}`)
      .join(" ");
  }
  const beat: ILandingFilm.IBeat | undefined = film.beats.find(
    (b: ILandingFilm.IBeat): boolean => b.anchor === focus,
  );
  return beat === undefined
    ? ""
    : `#${beat.anchor} keeps ${beat.cites.join(" and ")}: ${beat.text}`;
}
