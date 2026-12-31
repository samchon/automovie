import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { readPoint } from "../influence/readPoint";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseEntry } from "./ILooseEntry";
import type { ILooseSevered } from "./ILooseSevered";
import type { ILooseState } from "./ILooseState";
import { SAME } from "./SAME";
import { listCrossings } from "./listCrossings";
import { namesPart } from "./namesPart";
import { pierceCell } from "./pierceCell";

/**
 * Follow the edges that cut through a step.
 *
 * An edge and all points go straight from their old to their new places. In the order of time each
 * crossing of a side switches the triangles beside it: one in which the edge was is left, and a cut
 * runs from where it came in to there, and one in which it was not is entered. So every layer of a
 * fold is cut, and nothing is looked for by its distance. A cord parts wherever the edge crosses its axis.
 *
 * Where the edge stands in a triangle when its time begins, it came in there. Where it still does
 * when its time ends, the cut goes up to it.
 *
 * @param places Places of all points at the begin of the step.
 */
export function followEdges(
  one: ILooseCase,
  places: Float64Array,
  state: ILooseState,
  begin: number,
  end: number,
): IFollowed {
  const { matters, props: { changes } } = one;
  const cuts: ILooseCut[][] = matters.map(() => []);
  const before: readonly ILooseEntry[] = state.swept?.entries ?? [];
  const edges = changes.filter(
    (change): change is AutoMoviePhysicsLooseSimulation.IEdge => change.type === "edge" && begin >= change.during.start - SAME && end <= change.during.end + SAME,
  );
  if (edges.length === 0)
    return { cuts, entries: before, changed: false, settle: () => before };

  const entries: ILooseEntry[] = before.filter(
    ({ statement }) => !edges.some((edge) => edge.statement === statement),
  );
  for (const edge of edges) {
    const { statement, during } = edge;
    const [from, to]: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = [
      placeEdge(edge, begin),
      placeEdge(edge, end),
    ];
    for (
      const [number, { part, declared, first, count, mesh: { cells, parents }, rest }] of
      matters.entries()
    ) {
      if (!namesPart([edge.part], part) || declared.type === "volume") continue;
      const width: number = declared.type === "cord" ? 2 : 3;
      const [old, now]: readonly Float64Array[] = [places, state.places].map(
        (all) => all.subarray(3 * first, 3 * (first + count)),
      );
      const crossings = listCrossings(
        { cells, width, rest, before: old, after: now },
        from,
        to,
      );
      if (width === 2) {
        for (const { cells: [cell], rest: place } of crossings)
          cuts[number].push({ from: { cell, place }, to: { cell, place }, second: end, statement });
        continue;
      }
      const stands: Map<number, readonly number[]> = new Map(
        before.filter((entry) => entry.statement === statement && entry.matter === number).map(
          ({ cell, place }) => [cell, place],
        ),
      );
      /** Where on the rest shape the edge goes through a triangle, or `null`. */
      function restIn(
        cell: number,
        all: Float64Array,
        line: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
      ): readonly number[] | null {
        const corners: readonly number[] = [
          ...cells.subarray(3 * cell, 3 * cell + 3),
        ];
        const { weights, share } = pierceCell(all, corners, line);
        // Along the plane of the triangle the shares overflow, and the edge goes through nothing.
        const pierces: boolean = share >= 0 && share <= 1 && Math.min(...weights) >= 0;
        if (!pierces) return null;
        return [0, 1, 2].map((axis) =>
          corners.reduce(
            (sum, corner, k) => sum + weights[k] * rest[3 * corner + axis],
            0,
          ),
        );
      }
      if (Math.abs(begin - during.start) <= SAME)
        for (let cell: number = 0; cell < parents.length; ++cell) {
          const place: readonly number[] | null = restIn(cell, old, from);
          if (place) stands.set(cell, place);
        }
      for (const { cells: own, rest: place } of crossings)
        for (const cell of own) {
          const came: readonly number[] | undefined = stands.get(cell);
          if (!came) {
            stands.set(cell, place);
            continue;
          }
          stands.delete(cell);
          cuts[number].push({
            from: { cell, place: came },
            to: { cell, place },
            second: end,
            statement,
          });
        }
      if (Math.abs(end - during.end) <= SAME) {
        for (const [cell, came] of stands) {
          const place: readonly number[] | null = restIn(cell, now, to);
          if (place)
            cuts[number].push({ from: { cell, place: came }, to: { cell, place }, second: end, statement });
        }
        continue;
      }
      for (const [cell, [x, y, z]] of stands)
        entries.push({ statement, matter: number, cell, place: [x, y, z] });
    }
  }

  function settle(
    { one: { matters: after }, state: { places: all }, changes: made }: ILooseSevered,
  ): readonly ILooseEntry[] {
    return entries.map((entry) => {
      const { statement, matter, cell } = entry;
      const change = made[matter];
      const edge = edges.find((own) => own.statement === statement);
      if (!change || !edge) return entry;
      const { first, count, mesh: { cells } } = after[matter];
      const [now, line]: readonly [Float64Array, readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple]] = [
        all.subarray(3 * first, 3 * (first + count)),
        placeEdge(edge, end),
      ];
      let [best, deepest]: [number, number] = [-1, -Infinity];
      for (const [part, origin] of change.cells.entries()) {
        if (origin !== cell) continue;
        const deep: number = Math.min(
          ...pierceCell(now, [...cells.subarray(3 * part, 3 * part + 3)], line).weights,
        );
        if (best < 0 || deep > deepest) [best, deepest] = [part, deep];
      }
      return { ...entry, cell: best };
    });
  }
  return { cuts, entries, changed: true, settle };
}

/** What edges did in a step. */
interface IFollowed {
  /** The cuts of each matter. */
  readonly cuts: readonly (readonly ILooseCut[])[];

  /** Where edges stand in cells at its end, in the cells before these cuts. */
  readonly entries: readonly ILooseEntry[];

  /** Whether that is another list than before. */
  readonly changed: boolean;

  /** The same in the cells that the cuts have made. */
  readonly settle: (severed: ILooseSevered) => readonly ILooseEntry[];
}

/** Both ends of an edge in the world. */
function placeEdge(
  { from, to, move }: AutoMoviePhysicsLooseSimulation.IEdge,
  second: number,
): readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const frame: Float64Array = new Float64Array(FRAME);
  readMoveFrame(move, second, frame, 0);
  return [readPoint(frame, 0, from), readPoint(frame, 0, to)];
}
