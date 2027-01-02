import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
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
import { namePart } from "./namePart";
import { orderRestLayers } from "./orderRestLayers";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readHinge } from "./readHinge";
import { readMomenta } from "./readMomenta";
import { readStartBases } from "./readStartBases";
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
  initialStates?: readonly AutoMoviePhysicsLooseSimulation.IState[],
): ISettled {
  const { report, props } = moving;
  const { start } = props.interval;
  const one: ILooseCase = standStill(moving, start);
  // A part has the shapes that it got before, and stands in the one of this second.
  const seeded =
    initialStates !== undefined && initialStates.length > 0
      ? layInitialStart(moving, one, start, initialStates)
      : {
          laidStart: layStart(one, start),
          bases: layBases(moving, start),
          openedStates: [] as readonly AutoMoviePhysicsLooseSimulation.IState[],
        };
  const { laidStart, bases, openedStates } = seeded;
  const laid: ILooseState = createState(
    one,
    laidStart,
    start,
    readBase(moving, bases, start),
  );
  if (openedStates.length > 0) {
    const bodiesOf = one.props.bodies;
    for (const [hold, { loop }] of one.holds.entries())
      if (
        loop &&
        openedStates.some(
          (own) =>
            own.opened?.includes(loop.coupling) &&
            own.part.body === bodiesOf[loop.index]!.body,
        )
      )
        laid.parted[hold] = 1;
  }
  // One inextensible strand hanging from one prescribed pin has
  // no second target to fit. Its free legs need neither a
  // contact layout nor a relaxation clock. A declared settling duration
  // still asks for the evolution from the supplied initial state.
  if (
    props.settling === undefined && !initialStates?.length &&
    one.cords.length === 1 && one.cords[0]!.strands.length === 1 &&
    one.cords[0]!.cord.stretch === null && !one.cords[0]!.cord.closed &&
    one.ties.length === 1 && !one.holds.length && !one.guides.length &&
    !one.meshes && !one.rigids.length && !one.solids.length &&
    !one.bends.length && !one.curls.length && !one.laws.length && !one.pushes.length &&
    !props.contacts.length && !props.changes.length && !props.strands?.length &&
    !props.supports?.length
  ) {
    const status = { exact: false };
    const hanging = solveCatenaryRest(one, laid, status);
    if (status.exact) return finish(hanging, true, laid.lengths);
  }
  const size: number = readSize(one);
  const bound: ILooseSettling = boundRest(one, size);
  const { longest } = bound;
  const span: ILooseSpan = prepareSpan(one, start, start + longest, laid);
  const wide: Float64Array = fitReach(one, span, laid, [start]);
  const catenaryStatus: { exact: boolean } = { exact: false };
  const fitted: ILooseState = { ...laid, lengths: wide };
  const warm: ILooseState = props.settling !== undefined || initialStates?.length
    ? fitted
    : solveCatenaryRest(one, fitted, catenaryStatus);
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

  return finish(state, rests, wide);

  function finish(found: ILooseState, settled: boolean, fitted: Float64Array): ISettled {
    const { speeds, rigids } = carrySpeeds(moving, found, start);
    const momenta = readMomenta(moving.rigids, rigids, start);
    return {
      rests: settled,
      state: {
        ...found,
        bases,
        lengths: fitted === laid.lengths ? found.lengths : restoreLengths(found.lengths, laid.lengths, fitted),
        attitudesBefore: found.attitudes,
        speeds,
        before: found.places,
        past: speeds,
        rigids,
        rigidsBefore: rigids,
        momenta,
        momentaBefore: momenta,
        turnsBefore: found.turns,
        step: 0,
        jumped: false,
        rest: found.places,
        rigidsRest: rigids,
        since: start,
      },
    };
  }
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
  const order: ReturnType<typeof orderRestLayers> = orderRestLayers(one.matters.length, meshes.crosses.values());
  if (order === null) return [span];
  const layerOf: Int32Array = new Int32Array(one.matters.length);
  for (const [layer, matters] of order.entries())
    for (const matter of matters) layerOf[matter] = layer;
  // Each pair moves with the part that lies over the other one, so one pass hands all of them out.
  const crosses: Map<number, ILooseCross>[] = order.map(() => new Map());
  for (const [key, cross] of meshes.crosses)
    crosses[layerOf[cross.rule.still === 0 ? cross.second : cross.first]!]!.set(key, cross);
  return order.map((_, layer): ILooseSpan => {
    const lightness: Float64Array = meshes.lightness.map((value, point) =>
      layerOf[one.owners[point]!] === layer ? value : 0,
    );
    const own: ILooseMeshSpan = {
      ...meshes,
      lightness,
      led: Array.from(lightness, (value) => value === 0),
      crosses: crosses[layer]!,
    };
    return { ...span, meshes: own };
  });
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
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(law.length, props.interval.start, "right", value);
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

/**
 * Lay the initial state for settling when authored initial states are supplied.
 *
 * Validates each supplied state against the request's parts, seeds known free rigid bodies
 * before calling {@link layStart} (so supplied free bodies do not fall back to the origin or
 * emit `"missing"` findings, while omitted free bodies still do), and overlays any supplied
 * jointed-group or loose-part poses.
 */
function layInitialStart(
  moving: ILooseCase,
  one: ILooseCase,
  second: number,
  states: readonly AutoMoviePhysicsLooseSimulation.IState[],
): {
  readonly laidStart: Pick<ILooseState, "places" | "speeds" | "rigids" | "turns">;
  readonly bases: Float64Array;
  readonly openedStates: readonly AutoMoviePhysicsLooseSimulation.IState[];
} {
  const { report, matters, groups, rigids: bodies, joints } = one;
  const partKey = (part: AutoMoviePhysicsLooseSimulation.IPart): string =>
    `${part.body}/${part.loose ?? ""}/${part.link ?? ""}`;
  const asked: readonly {
    readonly part: AutoMoviePhysicsLooseSimulation.IPart;
    readonly key: string;
    readonly places: number;
    readonly speeds: number;
  }[] = [
    ...matters.map(({ part, count }) => ({
      part,
      key: partKey(part),
      places: 3 * count,
      speeds: 3 * count,
    })),
    ...groups.map(({ part, count }) => ({
      part,
      key: partKey(part),
      places: 7 * count,
      speeds: 6 * count,
    })),
  ];
  const knownParts: Set<string> = new Set();
  for (const { key } of asked) knownParts.add(key);
  for (const { part } of one.carried) knownParts.add(partKey(part));

  // Single linear pass over supplied states: deterministic first-wins for duplicates,
  // and collect unknown parts in declaration order without repeated array copies.
  const byPart: Map<string, AutoMoviePhysicsLooseSimulation.IState> = new Map();
  const unknownParts: AutoMoviePhysicsLooseSimulation.IPart[] = [];
  for (let i: number = 0; i < states.length; ++i) {
    const state: AutoMoviePhysicsLooseSimulation.IState = states[i]!;
    const key: string = partKey(state.part);
    if (!knownParts.has(key)) {
      unknownParts.push(state.part);
      continue;
    }
    if (!byPart.has(key)) byPart.set(key, state);
  }

  const given: readonly (AutoMoviePhysicsLooseSimulation.IState | null)[] = asked.map(
    ({ part, key, places, speeds }) => {
      const own: AutoMoviePhysicsLooseSimulation.IState | undefined = byPart.get(key);
      if (!own) return null;
      const name: readonly number[] =
        part.loose === null ? [part.body] : [part.body, part.loose];
      const allFinite = (values: Float64Array): boolean => {
        for (let i: number = 0; i < values.length; ++i) {
          const v: number = values[i]!;
          if (!(v > -Infinity && v < Infinity)) return false;
        }
        return true;
      };
      if (
        own.places.length !== places ||
        own.speeds.length !== speeds ||
        !allFinite(own.places) ||
        !allFinite(own.speeds)
      ) {
        report.tell(
          "range",
          [own.places.length, own.speeds.length],
          `${places} numbers for the places and ${speeds} for the speeds`,
          `The state of ${namePart(part)} does not fit it. It begins as its rig lays it.`,
          "Give three numbers for each point, or place, attitude and both speeds of each link.",
        );
        return null;
      }
      if (own.rest && own.rest.length !== (part.loose === null ? 0 : places)) {
        report.tell(
          "range",
          [...name, own.rest.length],
          part.loose === null ? "no rest shape for links" : `${places} coordinates`,
          `The state of ${namePart(part)} brings a rest shape that does not fit it. It keeps that of its rig.`,
          "Give three numbers for each point of a part, and none for links.",
        );
        return { ...own, rest: null };
      }
      return own;
    },
  );
  for (const part of unknownParts) {
    report.tell(
      "reference",
      part.loose === null ? [part.body] : [part.body, part.loose],
      "a part of this request",
      `The state of ${namePart(part)} belongs to nothing that is moved here. It is left out.`,
      "Name a part that is listed.",
    );
  }

  const begunRigids: Float64Array = new Float64Array(STATE * bodies.length);
  const knownGroups: Set<number> = new Set();
  for (const [group, { first, count, part }] of groups.entries()) {
    const own: AutoMoviePhysicsLooseSimulation.IState | null =
      given[matters.length + group]!;
    if (!own) continue;
    for (let k: number = 0; k < count; ++k) {
      const root: Float64Array = new Float64Array(STATE);
      root.set(own.places.subarray(7 * k, 7 * k + 7), 0);
      const qx: number = root[3]!;
      const qy: number = root[4]!;
      const qz: number = root[5]!;
      const qw: number = root[6]!;
      // Scale by the largest component before squaring so very large or tiny quaternions
      // neither overflow to Infinity nor underflow to 0.
      const maxQ: number = Math.max(
        Math.abs(qx),
        Math.abs(qy),
        Math.abs(qz),
        Math.abs(qw),
      );
      if (maxQ > 0 && maxQ < Infinity) {
        const sx: number = qx / maxQ;
        const sy: number = qy / maxQ;
        const sz: number = qz / maxQ;
        const sw: number = qw / maxQ;
        const size: number = Math.sqrt(sx * sx + sy * sy + sz * sz + sw * sw);
        root[3] = sx / size;
        root[4] = sy / size;
        root[5] = sz / size;
        root[6] = sw / size;
      } else {
        report.tell(
          "range",
          [part.body, k],
          "an attitude",
          `The state of ${namePart(part)} has an attitude whose four numbers are 0. It begins upright.`,
          "Give a unit quaternion behind each place.",
        );
        root[3] = 0;
        root[4] = 0;
        root[5] = 0;
        root[6] = 1;
      }
      begunRigids.set(
        writeRoot(bodies[first + k]!.shape, second, root, -1),
        STATE * (first + k),
      );
    }
    knownGroups.add(group);
  }

  const laidStart = layStart(one, second, {
    rigids: begunRigids,
    isKnown: (group) => knownGroups.has(group),
  });

  // Overlay supplied loose-joint groups and update joint coordinates to match.
  let hasJointedInput: boolean = false;
  for (const [group, { first, count, joints: hinges }] of groups.entries()) {
    if (hinges === 0 || !knownGroups.has(group)) continue;
    laidStart.rigids.set(
      begunRigids.subarray(STATE * first, STATE * (first + count)),
      STATE * first,
    );
    hasJointedInput = true;
  }
  if (hasJointedInput) {
    const read: readonly (readonly number[])[] = joints.map(
      (joint) =>
        joint.off?.values ??
        readHinge(one, joint, laidStart.rigids, laidStart.turns, second, "right")
          .reading.values,
    );
    for (const [joint, { first }] of joints.entries())
      laidStart.turns.set(read[joint]!, first);
  }

  // Overlay supplied loose-part places and rest shapes.
  let customShapes: Float64Array | null = null;
  for (const [matter, { first }] of matters.entries()) {
    const own: AutoMoviePhysicsLooseSimulation.IState | null = given[matter]!;
    if (!own) continue;
    laidStart.places.set(own.places, 3 * first);
    if (own.rest) {
      customShapes ??= one.rest.slice();
      customShapes.set(own.rest, 3 * first);
    }
  }
  const bases: Float64Array =
    customShapes !== null
      ? readStartBases(moving, customShapes, second)
      : layBases(moving, second);
  const openedStates: AutoMoviePhysicsLooseSimulation.IState[] = [];
  for (const own of given)
    if (own !== null && own.opened !== undefined && own.opened.length > 0)
      openedStates.push(own);
  return { laidStart, bases, openedStates };
}
