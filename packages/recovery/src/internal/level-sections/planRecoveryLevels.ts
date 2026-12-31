import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryIndexedMesh,
  IAutoMovieRecoveryScalarIndex,
} from "../contracts";

import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "./IRecoveryLevelGroup";
import type { IRecoveryLevelPlan } from "./IRecoveryLevelPlan";
import type { IRecoveryLevelStation } from "./IRecoveryLevelStation";
import { cutRecoveryMeshLevel } from "./cutRecoveryMeshLevel";
import { findRecoveryLevelJunctions } from "./findRecoveryLevelJunctions";
import { groupRecoveryLevelContours } from "./groupRecoveryLevelContours";
import { isRecoveryLevelRidge } from "./isRecoveryLevelRidge";
import { measureRecoveryFlatSteps } from "./measureRecoveryFlatSteps";
import { splitRecoveryLevelBorder } from "./splitRecoveryLevelBorder";
import { traceRecoveryLevelBorders } from "./traceRecoveryLevelBorders";

/**
 * Plan the cuts of a sweep so that between two of them no curve starts, ends,
 * divides or joins, except at the point of a cone or a corner.
 *
 * The curves of a mesh change only at heights of its vertices. Such a
 * height gets two cuts at the height itself, one as it is reached from below
 * and one as it is left above; between them lie only pieces of the plane. This
 * holds for a flat top, a step, a fork of any number of branches and any mixture
 * of them, and needs no distance around the height. It holds for open meshes as
 * well, whose border can lie in the plane too.
 *
 * The cone or corner that ends at a point is exact from the nearest vertex
 * around the point on, so a cut is placed there. A ridge is a line without an
 * area, which no curve can surround: its curve is closed flat at the tolerance
 * before it.
 *
 * A vertex whose faces form neither a closed nor an open fan spoils the slab
 * around it, unless only edges and faces at its own height are irregular, which
 * the two cuts there take in. Where the capacity allows, that slab ends half
 * way to the neighbouring heights.
 *
 * @param input The mesh, its heights and the caller's step, tolerance and
 *   capacity.
 */
export function planRecoveryLevels(input: {
  skin: IAutoMovieRecoveryIndexedMesh;
  heights: readonly number[];
  index: IAutoMovieRecoveryScalarIndex.ICreateResult;
  vertexFaces: ReadonlyMap<number, ReadonlySet<number>>;
  criticals: readonly IAutoMovieMeshCriticalVertex[];
  stepMm: number;
  toleranceMm: number;
  maxSections: number;
}): IRecoveryLevelPlan {
  const { skin, heights }: typeof input = input;
  const distinct: number[] = [...new Set(heights)].sort(
    (a: number, b: number): number => a - b,
  );
  const rank = new Map(distinct.map((height, index) => [height, index]));
  const low: number = distinct[0]!,
    high: number = distinct[distinct.length - 1]!;
  const flat: Map<number, number[]> = new Map();
  for (const [face, [a, b, c]] of skin.triangles.entries()) {
    const level: number = heights[a]!;
    if (heights[b] !== level || heights[c] !== level) continue;
    const list: number[] | undefined = flat.get(level);
    if (list === undefined) flat.set(level, [face]);
    else list.push(face);
  }
  const cuts: Map<number, IRecoveryLevelStation> = new Map();
  const ridges: IRidge[] = [];
  /** Cut one height from both sides, and keep two cuts only where they differ. */
  function cut(heightMm: number): IRecoveryLevelStation {
    const known: IRecoveryLevelStation | undefined = cuts.get(heightMm);
    if (known !== undefined) return known;
    const faces: readonly number[] = input.index.cut(heightMm);
    const ended: IRecoveryLevelStation["ended"] = { before: [], after: [] };
    const rawBelow: IRecoveryLevelContour[] = cutRecoveryMeshLevel(skin, heights, faces, heightMm, "below");
    const rawAbove: IRecoveryLevelContour[] = rank.has(heightMm)
      ? cutRecoveryMeshLevel(skin, heights, faces, heightMm, "above")
      : rawBelow;
    function separateSide(
      raw: readonly IRecoveryLevelContour[],
      side: "below" | "above",
    ): IRecoveryLevelContour[] {
      return raw.filter((contour: IRecoveryLevelContour): boolean => {
        if (!isRecoveryLevelRidge(contour)) return true;
        ridges.push({ heightMm, side, faces: contour.faces });
        ended[side === "below" ? "before" : "after"].push(contour);
        return false;
      });
    }
    const below: IRecoveryLevelContour[] = separateSide(rawBelow, "below");
    const above: IRecoveryLevelContour[] = separateSide(rawAbove, "above");
    const lines: IRecoveryLevelContour[] = traceRecoveryLevelBorders(
      skin,
      heights,
      faces,
      heightMm,
    );
    const groups: IRecoveryLevelGroup[] = groupRecoveryLevelContours(
      skin,
      below,
      above,
      flat.get(heightMm) ?? [],
      lines,
    );
    for (const group of groups)
      if (group.kind === "tip") {
        ended.before.push(
          ...group.below.map((i: number): IRecoveryLevelContour => below[i]!),
        );
        ended.after.push(
          ...group.above.map((i: number): IRecoveryLevelContour => above[i]!),
        );
      }
    const alive: Set<IRecoveryLevelContour> = new Set(
      groups.flatMap((group: IRecoveryLevelGroup): IRecoveryLevelContour[] =>
        group.kind === "tip"
          ? []
          : [
              ...group.below.map((i: number): IRecoveryLevelContour => below[i]!),
              ...group.above.map((i: number): IRecoveryLevelContour => above[i]!),
            ],
      ),
    );
    let station: IRecoveryLevelStation;
    if (
      groups.some(
        ({ kind }: IRecoveryLevelGroup): boolean => kind === "change",
      )
    ) {
      const before: IRecoveryLevelContour[] = below.filter(
        (c: IRecoveryLevelContour): boolean => alive.has(c),
      ),
        after: IRecoveryLevelContour[] = above.filter(
          (c: IRecoveryLevelContour): boolean => alive.has(c),
        );
      const junctions: Set<number> = findRecoveryLevelJunctions([
        ...before,
        ...after,
        ...lines,
      ]);
      const borders: IRecoveryLevelContour[] = [];
      const pieces: number[][] = lines.map(
        (line: IRecoveryLevelContour): number[] =>
          splitRecoveryLevelBorder(line, junctions).map(
            (piece: IRecoveryLevelContour): number => borders.push(piece) - 1,
          ),
      );
      station = {
        heightMm,
        before,
        after,
        ended,
        borders,
        junctions,
        groups: groups.flatMap((
          group: IRecoveryLevelGroup,
        ): IRecoveryLevelGroup[] =>
          group.kind === "tip"
            ? []
            : [{
                ...group,
                below: group.below.map((i: number): number => before.indexOf(below[i]!)),
                above: group.above.map((i: number): number => after.indexOf(above[i]!)),
                borders: group.borders.flatMap((i: number): number[] => pieces[i]!),
              }],
        ),
      };
    } else
      station = {
        heightMm,
        // One curve runs through the faces on both of its sides.
        before: groups.flatMap((
          group: IRecoveryLevelGroup,
        ): IRecoveryLevelContour[] =>
          group.kind !== "pass"
            ? []
            : [{
                ...below[group.below[0]!]!,
                below: below[group.below[0]!]!.faces,
                faces: new Set([...below[group.below[0]!]!.faces, ...above[group.above[0]!]!.faces]),
              }],
        ),
        after: null,
        ended,
        borders: [],
        junctions: new Set(),
        groups: [],
      };
    cuts.set(heightMm, station);
    return station;
  }
  const planned: Set<number> = new Set();
  const tips: IAutoMovieMeshCriticalVertex[] = [],
    unresolved: IAutoMovieMeshCriticalVertex[] = [];
  for (const event of input.criticals) {
    if (!event.manifold && !event.border && !event.planar)
      unresolved.push(event);
    else if (!event.flat && (event.lower === 0 || event.upper === 0)) {
      tips.push(event);
      let nearest: number = event.lower === 0 ? Infinity : -Infinity;
      for (const face of input.vertexFaces.get(event.vertex)!)
        for (const vertex of skin.triangles[face]!)
          if (skin.canon[vertex] !== event.vertex)
            nearest = event.lower === 0
              ? Math.min(nearest, heights[vertex]!)
              : Math.max(nearest, heights[vertex]!);
      planned.add(nearest);
      cut(nearest);
      continue;
    }
    cut(event.level);
  }
  const steps: number[] = [];
  for (const [level, faces] of flat)
    if (
      !cuts.has(level) &&
      measureRecoveryFlatSteps(skin, faces) > input.toleranceMm
    )
      steps.push(level);
  for (let k: number = 0; low + (k + 0.5) * input.stepMm < high; k++) {
    const level: number = low + (k + 0.5) * input.stepMm;
    planned.add(level);
    cut(level);
  }
  // Cutting a step may find another ridge, so the ridges are closed last.
  const required: number = count(cuts.values(), planned) + 2;
  const sloped: number[] = required + 2 * steps.length > input.maxSections
    ? steps
    : [];
  if (sloped.length === 0) for (const level of steps) cut(level);
  const guards: Set<number> = new Set();
  for (const { level } of unresolved) {
    const at: number = rank.get(level) ?? -1;
    for (const next of [distinct[at - 1], distinct[at + 1]]) {
      const middle: number = next === undefined
        ? level
        : level + (next - level) / 2;
      if (middle !== level && middle !== next && !cuts.has(middle))
        guards.add(middle);
    }
  }
  if (count(cuts.values(), planned) + 2 + guards.size <= input.maxSections)
    for (const level of guards) {
      planned.add(level);
      cut(level);
    }
  for (const ridge of [...ridges]) {
    const at: number = rank.get(ridge.heightMm) ?? -1;
    const next: number = distinct[ridge.side === "below" ? at - 1 : at + 1]!;
    const away: number = Math.min(
      input.toleranceMm,
      Math.abs(next - ridge.heightMm) / 2,
    );
    const heightMm: number = ridge.heightMm +
      (ridge.side === "below" ? -away : away);
    for (const level of [...planned])
      if (
        level !== heightMm &&
        level !== ridge.heightMm &&
        level > Math.min(heightMm, ridge.heightMm) &&
        level < Math.max(heightMm, ridge.heightMm)
      ) {
        planned.delete(level);
        cuts.delete(level);
      }
    const station: IRecoveryLevelStation = cut(heightMm);
    const closing = (contour: IRecoveryLevelContour): boolean =>
      [...contour.faces].some((face: number): boolean => ridge.faces.has(face));
    const before: IRecoveryLevelContour[] = station.before,
      after: IRecoveryLevelContour[] = station.after ?? station.before;
    const kept: IRecoveryLevelContour[] = (ridge.side === "below" ? after : before).filter(
      (contour: IRecoveryLevelContour): boolean => !closing(contour),
    );
    const upper: IRecoveryLevelContour[] = ridge.side === "below"
      ? kept
      : after,
      lower: IRecoveryLevelContour[] = ridge.side === "below" ? before : kept;
    cuts.set(heightMm, {
      heightMm,
      before: lower,
      after: upper,
      ended: {
        before: [...station.ended.before, ...before.filter((
          contour: IRecoveryLevelContour,
        ): boolean => !lower.includes(contour))],
        after: [...(station.after === null ? station.ended.before : station.ended.after), ...after.filter((
          contour: IRecoveryLevelContour,
        ): boolean => !upper.includes(contour))],
      },
      borders: [],
      junctions: findRecoveryLevelJunctions([...lower, ...upper]),
      groups: [...new Set([...lower, ...upper])].map((
        contour: IRecoveryLevelContour,
      ): IRecoveryLevelGroup => {
        const below: number = lower.indexOf(contour),
          above: number = upper.indexOf(contour);
        return {
          below: below < 0 ? [] : [below],
          above: above < 0 ? [] : [above],
          faces: [],
          borders: [],
          kind: below < 0 || above < 0 ? "change" : "pass",
        };
      }),
    });
  }
  const empty = (heightMm: number): IRecoveryLevelStation => ({
    heightMm,
    before: [],
    after: null,
    ended: { before: [], after: [] },
    borders: [],
    junctions: new Set(),
    groups: [],
  });
  const stations: IRecoveryLevelStation[] = [
    empty(low - input.stepMm / 2),
    ...[...cuts.values()]
      .filter((station: IRecoveryLevelStation): boolean => station.after !== null || planned.has(station.heightMm))
      .sort((a: IRecoveryLevelStation, b: IRecoveryLevelStation): number => a.heightMm - b.heightMm),
    empty(high + input.stepMm / 2),
  ];
  return {
    stations,
    tips,
    ridges: ridges.map(({ faces }: IRidge): ReadonlySet<number> => faces),
    unresolved,
    sloped,
    sections: stations.reduce(
      (sum: number, { after }: IRecoveryLevelStation): number => sum + (after === null ? 1 : 2),
      0,
    ),
  };
}

function count(
  stations: Iterable<IRecoveryLevelStation>,
  planned: ReadonlySet<number>,
): number {
  let sections: number = 0;
  for (const { after, heightMm } of stations)
    sections +=
    after !== null ? 2 : planned.has(heightMm) ? 1 : 0;
  return sections;
}

interface IRidge {
  heightMm: number;
  side: "below" | "above";
  faces: Set<number>;
}
