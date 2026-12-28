import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { MOVES } from "./MOVES";
import { WATCHED } from "./WATCHED";
import { boundPoints } from "./boundPoints";
import { carrySpeeds } from "./carrySpeeds";
import { comeToRest } from "./comeToRest";
import { createState } from "./createState";
import { fitReach } from "./fitReach";
import { layBases } from "./layBases";
import { layStart } from "./layStart";
import { leavesOf } from "./leavesOf";
import { measureApart } from "./measureApart";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readMomenta } from "./readMomenta";
import { restoreLengths } from "./restoreLengths";
import { solveCatenaryRest } from "./solveCatenaryRest";
import { solveSheetRest } from "./solveSheetRest";
import { squared } from "./squared";
import { standStill } from "./standStill";
import { stopState } from "./stopState";
import { tellFaults } from "./tellFaults";
import { turnLaps } from "./turnLaps";
import { turnMarks } from "./turnMarks";

/**
 * Let everything come to rest while what leads stands as it does at the first second, and
 * give each part the speed of what holds it.
 *
 * Cords and bodies on joints are waited for until they rest within the tolerance. Sheets and volumes get a stated short time,
 * since each of their small steps costs far more and a fold that still creeps is not seen.
 *
 * What does not come to rest begins as it stands after the time to settle. If it went farther than its own size it goes
 * on for ever, so it begins where it was laid.
 */
export function settleLoose(
  moving: ILooseCase,
  budget: { left: number },
  finalOnly: boolean = false,
): ISettled {
  const { report, props } = moving;
  const { start } = props.interval;
  const one: ILooseCase = standStill(moving, start);
  // A part has the shapes that it got before, and stands in the one of this second.
  const bases: Float64Array = layBases(moving, start);
  const laid: ILooseState = createState(
    one,
    layStart(one, start),
    start,
    readBase(moving, bases, start),
  );
  const size: number = readSize(one);
  const bound: ILooseSettling = boundRest(one, size);
  const { longest } = bound;
  const span: ILooseSpan = prepareSpan(one, start, start + longest, laid);
  const wide: Float64Array = fitReach(one, span, laid, [start]);
  const catenaryStatus: { exact: boolean } = { exact: false };
  const warm: ILooseState = solveCatenaryRest(
    one,
    { ...laid, lengths: wide },
    catenaryStatus,
  );
  // Do not report overlaps on the unsettled initial guess (e.g. free bodies laid at the origin before settling).
  const silent: ILooseCase = { ...one, report: one.report.open() };
  const initialMarks = turnMarks(silent, span, warm, start, true);
  // Under `start: "settled"`, active whole-attitude holds involving unsettled loose points align the two ends
  // rather than locking the arbitrary layStart pose; non-point rigid holds preserve their initial relative turn.
  const bonds: Float64Array = initialMarks.bonds.slice();
  for (let hold: number = 0; hold < one.holds.length; ++hold) {
    const own = one.holds[hold]!;
    if (!own.turns) continue;
    const hasLoosePoints: boolean =
      leavesOf(own.a, true).some(({ points }) => points.length > 0) ||
      leavesOf(own.b, true).some(({ points }) => points.length > 0);
    if (!hasLoosePoints) continue;
    const at: number = 4 * hold;
    if (
      bonds[at] !== 0 ||
      bonds[at + 1] !== 0 ||
      bonds[at + 2] !== 0 ||
      bonds[at + 3] !== 0
    ) {
      bonds[at] = 0;
      bonds[at + 1] = 0;
      bonds[at + 2] = 0;
      bonds[at + 3] = 1;
    }
  }
  const begin: ILooseState = {
    ...warm,
    ...initialMarks,
    bonds,
    laps: turnLaps(silent, span, warm, start, true),
  };

  let state: ILooseState = begin;
  // A sheet or a volume counts as settled while it still creeps, so its rest is not known.
  let rests: boolean = !one.meshes;
  const exactCordRest: boolean =
    catenaryStatus.exact &&
    span.weave.crosses.size === 0 &&
    props.settling === undefined;
  for (const layer of exactCordRest ? [] : restLayers(one, span)) {
    // Within a stated time it moves, and nobody asks for its rest.
    const asked: boolean = finalOnly && props.settling === undefined && one.meshes !== null;
    const answer: ReturnType<typeof solveSheetRest> | null = !asked
      ? null
      : layer === span
        ? solveSheetRest(
            { ...moving, report: silent.report },
            layer,
            state,
            bound,
            budget,
          )
        : "sheets that lie on each other";
    if (typeof answer === "string")
      report.tell("undecided", longest, "a cloth whose rest is sought", `The search for the rest of a cloth does not know ${answer}. So at second ${start} it begins as steps of time leave it after ${longest} seconds at most, and it may still creep.`, "Leave that out, or state how long the cloth settles.");
    const sought = typeof answer === "string" ? null : answer;
    let [found, moves]: [ILooseState, number | null] = [state, null];
    if (sought) {
      // It tells the rest or that none was found, and steps of time would tell no more.
      [found, moves] = [{ ...state, places: sought.places }, sought.moves];
      rests = moves === null;
    } else {
      const { frames, since, ...rest } = comeToRest(
        one,
        layer,
        state,
        start,
        bound,
        budget,
      );
      [found, moves] = [rest.state, rest.moves];
      rests &&= moves === null;
      // Without a rest all of them count.
      tellFaults(one, frames, moves === null ? since : -Infinity);
    }
    const gone: boolean = moves !== null &&
      measureApart(one, found, layer === span ? laid : state) > size;
    if (sought?.missed !== undefined)
      report.tell("undecided", sought.missed, "a cloth that keeps its held levels", `At second ${start} the cloth stops moving but misses a held level by ${sought.missed} metres. It begins ${gone ? "where it was laid" : "as it stands then"}.`, "Check that the held levels, ties and contacts can be met together.");
    else if (moves !== null)
      report.tell("undecided", moves, sought ? "a cloth that comes to rest" : `everything at rest within ${longest} seconds`, `At second ${start} the loose parts do not come to rest${budget.left < 0 ? " before the operations are used up" : ""}: something still moves with ${moves} metres per second. They begin ${gone ? "where they were laid" : "as they stand then"}.`, "Give the state at the begin, or something on which they can rest.");
    if (!gone) state = layer === span ? found : stopState(one, found, start);
    if (budget.left < 0) break;
  }

  const { speeds, rigids } = carrySpeeds(moving, state, start);
  const momenta: Float64Array = readMomenta(moving.rigids, rigids, start);
  return {
    rests,
    state: {
      ...state,
      bases,
      lengths: restoreLengths(state.lengths, laid.lengths, wide),
      attitudesBefore: state.attitudes,
      speeds,
      before: state.places,
      past: speeds,
      rigids,
      rigidsBefore: rigids,
      momenta,
      momentaBefore: momenta,
      turnsBefore: state.turns,
      step: 0,
      jumped: false,
      rest: state.places,
      rigidsRest: rigids,
      since: start,
    },
  };
}

/** Where everything begins. */
interface ISettled {
  readonly state: ILooseState;

  /**
   * Whether cords and bodies were seen to stay there as long as a rest is watched, while everything that leads stood still,
   * or a sheet lies at the least of its potential.
   */
  readonly rests: boolean;
}

/**
 * Settle one-way layers from inside out. Otherwise the speeds of a falling outer
 * sheet decide when an inner one loses its momentum during dynamic relaxation.
 * Keep bodies that exchange forces or share a constraint in the coupled solve.
 */
function restLayers(one: ILooseCase, span: ILooseSpan): readonly ILooseSpan[] {
  const { meshes } = span;
  if (!meshes || meshes.crosses.size === 0 || meshes.passes.size > 0 ||
    one.cords.length || one.rigids.length || one.holds.length || one.solids.length ||
    one.pushes.length || one.laws.length) return [span];
  const below: Set<number>[] = one.matters.map(() => new Set<number>());
  for (const { first, second, rule } of meshes.crosses.values()) {
    if (first === second) continue;
    if (rule.still === null) return [span];
    if (rule.still === 0) below[second].add(first);
    else below[first].add(second);
  }
  const waiting: Set<number> = new Set(one.matters.keys());
  const layers: ILooseSpan[] = [];
  while (waiting.size > 0) {
    const active: Set<number> = new Set(
      [...waiting].filter((matter) =>
        [...below[matter]].every((lower) => !waiting.has(lower)),
      ),
    );
    if (active.size === 0 || active.size === one.matters.length) return [span];
    const lightness: Float64Array = meshes.lightness.map((value, point) =>
      active.has(one.owners[point]) ? value : 0,
    );
    const own: ILooseMeshSpan = {
      ...meshes,
      lightness,
      led: Array.from(lightness, (value) => value === 0),
      crosses: new Map(
        [...meshes.crosses].filter(([, { first, second, rule }]) =>
          active.has(rule.still === 0 ? second : first),
        ),
      ),
    };
    layers.push({ ...span, meshes: own });
    for (const matter of active) waiting.delete(matter);
  }
  return layers;
}

/** Seconds that cords and bodies get to settle, however small they are, once all holds are shut and before the rest is watched. */
const LEAST: number = 1;

/** Seconds that sheets and volumes get where none are stated, 480 small steps. A free hanging edge falls by more than a metre in it. */
const HANGS: number = 1 / 2;

/** Seconds over which a sheet or a volume must have stayed. A guess. */
const STAYS: number = 1 / 8;

/** Share of the size of the largest part that a point of a sheet or a volume may go in that time. */
const CREEPS: number = 1 / 1_000;

/** How often the largest part may fall by its own size before nothing has settled. One metre does so in about three seconds. */
const FALLS: number = 7;

/**
 * Read what counts as rest and how many seconds everything gets for it: those in which the holds shut and those to settle.
 * Without a sheet or a volume the latter follow from the time in which the largest part falls by its own size, and those over
 * which the rest is watched come on top.
 */
function boundRest(
  { holds, meshes, distance, props: { gravity, settling } }: Pick<ILooseCase, "holds" | "meshes" | "distance" | "props">,
  size: number,
): ILooseSettling {
  const shuts: number = holds.reduce(
    (most, { closes }) => Math.max(most, closes ?? 0),
    0,
  );
  if (meshes)
    return { shuts, longest: shuts + (settling ?? HANGS), way: CREEPS * size, lasts: STAYS };
  const pull: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const settles: number = pull === 0
    ? LEAST
    : Math.max(LEAST, FALLS * Math.sqrt((2 * size) / pull));
  return {
    shuts,
    longest: shuts + settles + WATCHED,
    way: MOVES * distance,
    lasts: WATCHED,
  };
}

/** Read the size of the largest part, metres. A cord has its length, and bodies on joints or ties all of theirs together. */
function readSize(
  { matters, cords, lengths, rest, rigids, props }: ILooseCase,
): number {
  let tied: number = 0;
  const value: Float64Array = new Float64Array(1);
  for (const law of props.laws) {
    if (law.type !== "tie") continue;
    let own: number;
    if (typeof law.length === "number") own = law.length;
    else {
      Cubic.readStagedCurve(law.length, props.interval.start, "right", value);
      own = value[0]!;
    }
    if (own > 0 && own !== Infinity) tied += own;
  }
  return Math.max(
    ...cords.map(({ start, pieces }) => lengths.subarray(start, start + pieces).reduce((
      sum,
      length,
    ) => sum + length, 0)),
    ...matters.slice(cords.length).map(({ first, count }) => {
      const box: Float64Array = boundPoints([rest], [Array.from({ length: count }, (
        _,
        point,
      ) => first + point)], [0]);
      return Math.sqrt(squared(box[3] - box[0]) + squared(box[4] - box[1]) + squared(box[5] - box[2]));
    }),
    // Bodies on joints or ties may hang below each other.
    rigids.reduce((sum, { reach }) => sum + 2 * reach, 0) + tied,
  );
}
