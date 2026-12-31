import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseState } from "./ILooseState";
import type { IMeshChange } from "./IMeshChange";
import { blendPoints } from "./blendPoints";
import { loseJoints } from "./loseJoints";
import { prepareLoose } from "./prepareLoose";
import { traceHolds } from "./traceHolds";
import { traceLaps } from "./traceLaps";
import { traceMarks } from "./traceMarks";
import { traceSwept } from "./traceSwept";

/**
 * Go on with other meshes of some parts.
 *
 * It is the one change for a cut along a line, a cut by an edge and a tear. Untouched parts retain their
 * local preparation. Global numbering, bends and constraints follow the new layout. A new point has the weighted
 * numbers of those between which it is born, which keeps mass, momentum and centre, because all of
 * these are linear within a cell. A point that is there twice has everything twice.
 *
 * Nothing before counts for whether it rests, because the forces jump where something came apart.
 *
 * @param changes For each matter its change, or `null`.
 */
export function changeMesh(
  given: ILooseCase,
  state: ILooseState,
  changes: readonly (IMeshChange | null)[],
  second: number,
): IChanged {
  const fresh: ILooseCase = {
    ...prepareLoose(given.report.open(), given.sourceLaws ? { ...given.props, laws: given.sourceLaws } : given.props, given.matters.map((matter, index) => {
      const { part, first, count, mesh } = matter;
      return {
        body: part.body,
        loose: part.loose!,
        mesh: changes[index]?.mesh ?? mesh,
        ...(!changes[index] && { previous: {
          matter,
          masses: given.masses.subarray(first, first + count),
          radii: given.radii.subarray(first, first + count),
          loads: given.loads.subarray(first, first + count),
          displaced: given.displaced[index],
        } }),
      };
    }), "rest", given.storage),
    report: given.report,
    ...(given.work ? { work: given.work } : {}),
    ...(given.storage ? { storage: given.storage } : {}),
  };
  // What came off its joint stays off.
  const one: ILooseCase = given.joints.reduce(
    (all, { off }, joint) =>
      off ? loseJoints(all, new Map([[joint, off.values]]), off.second) : all,
    fresh,
  );
  const growth: ILooseGrowth = traceGrowth(given, one, changes);
  function blend(values: Float64Array): Float64Array {
    return blendPoints(growth, values);
  }
  function take(
    values: Float64Array,
    from: ArrayLike<number>,
    width: number,
  ): Float64Array {
    const out: Float64Array = new Float64Array(width * from.length);
    for (let to: number = 0; to < from.length; ++to)
      if (from[to] >= 0)
      out.set(values.subarray(width * from[to], width * (from[to] + 1)), width * to);
    return out;
  }
  const holds: readonly number[] = traceHolds(given.holds, one.holds, growth);
  const [before, after]: [number, number] = [
    given.lengths.length,
    one.lengths.length,
  ];
  const pulls: Float64Array = new Float64Array(
    state.pulls.length + after - before + HELD * (one.holds.length - given.holds.length),
  );
  pulls.set(take(state.pulls, growth.pieces, 1));
  pulls.set(take(state.pulls.subarray(before), holds, HELD), after);
  pulls.set(
    state.pulls.subarray(before + HELD * given.holds.length),
    after + HELD * one.holds.length,
  );
  const places: Float64Array = blend(state.places);
  return {
    one, growth,
    state: {
      ...state, places, speeds: blend(state.speeds), before: blend(state.before), past: blend(state.past), bases: blend(state.bases),
      // What a cord yielded or was drawn stays the same share of each part of a piece.
      lengths: one.lengths.map((length, piece) => (length * state.lengths[growth.pieces[piece]]) / given.lengths[growth.pieces[piece]]),
      attitudes: take(state.attitudes, growth.pieces, 4), attitudesBefore: take(state.attitudesBefore, growth.pieces, 4),
      pulls, bonds: take(state.bonds, holds, 4), parted: Uint8Array.from(holds, (
        hold,
      ) => (hold < 0 ? 0 : state.parted[hold])),
      ...traceMarks(given, state, growth),
      guideMarks: given.guides.length > 0
        ? traceMarks({ masses: given.masses, solids: given.guides }, { marks: state.guideMarks }, growth).marks
        : new Map(),
      laps: traceLaps(given, one, state.laps, changes, growth), swept: state.swept && traceSwept(given, one, state.swept, changes, growth),
      rest: places, rigidsRest: state.rigids, since: second,
    },
  };
}

/** A request with other meshes, and its state. */
interface IChanged {
  readonly one: ILooseCase;
  readonly state: ILooseState;

  /** Where its points and pieces come from. */
  readonly growth: ILooseGrowth;
}

/** Number the origins of all points and pieces through all parts. */
function traceGrowth(
  given: ILooseCase,
  one: ILooseCase,
  changes: readonly (IMeshChange | null)[],
): ILooseGrowth {
  const points: number[] = [];
  const weights: number[] = [];
  for (const [matter, { first, count }] of given.matters.entries()) {
    const change: IMeshChange | null = changes[matter];
    if (change) {
      for (const point of change.points) points.push(first + point);
      for (const weight of change.weights) weights.push(weight);
    } else
      for (let point: number = first; point < first + count; ++point) {
        points.push(point, point, point);
        weights.push(1, 0, 0);
      }
  }
  // Cords occupy the first matter slots in both layouts.
  const pieces: readonly number[] = one.cords.flatMap(({ pieces: own }, cord) => {
    const change = changes[cord];
    return Array.from({ length: own }, (_, piece) => given.cords[cord].start + (change ? change.cells[piece] : piece));
  });
  return {
    points: Uint32Array.from(points),
    weights: Float64Array.from(weights),
    pieces: Uint32Array.from(pieces),
  };
}
