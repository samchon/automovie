import type { IAutoMovieStagingResult } from "@automovie/interface";

import { STATE } from "../free-flight/STATE";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { checkCords } from "./checkCords";
import { checkReach } from "./checkReach";
import { createState } from "./createState";
import { endBase } from "./endBase";
import { layStart } from "./layStart";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { readTies } from "./readTies";
import { standStill } from "./standStill";
import { stepFrame } from "./stepFrame";
import { turnMarks } from "./turnMarks";
import { watchRest } from "./watchRest";

/** Seconds after which nothing has settled. A part of 10 metres falls to its lowest place six times in them. */
const LONGEST: number = 10;

/**
 * Let everything come to rest while what leads stands as it does at the first second, and
 * give each part the speed of what carries it.
 */
export function settleLoose(moving: ILooseCase, budget: { left: number }): IAutoMovieStagingResult<ILooseState> {
  const { start } = moving.props.interval;
  const one: ILooseCase = standStill(moving, start);
  const laid = layStart(one, start);
  if (!laid.success) return laid;
  // A part has the shapes that it got before, and stands in the one of this second.
  let bases: Float64Array = moving.rest;
  for (const { during: { end } } of moving.props.changes.flatMap((change) => (change.type === "shape" && change.during.end <= start ? [change] : [])).sort((a, b) => a.during.end - b.during.end))
    bases = endBase(moving, bases, end);
  let state: ILooseState = createState(one, laid.value, start, readBase(moving, bases, start));
  const prepared = prepareSpan(one, start, start + LONGEST, state);
  if (!prepared.success) return prepared;
  let span: ILooseSpan = prepared.value;
  const reached = checkReach(one, span, state.places, state.rigids, state.lengths, start);
  if (!reached.success) return reached;
  const marks = turnMarks(one, span, state, start, true);
  if (!marks.success) return marks;
  state = { ...state, ...marks.value };

  for (let frame: number = 0; frame < 60 * LONGEST; ++frame) {
    const stop: number = start + (frame + 1) / 60;
    const read = stepFrame(one, span, state, start + frame / 60, stop, true, budget);
    if (!read.success) return read;
    ({ span } = read.value);
    const watched = watchRest(one, read.value.state, stop);
    ({ state } = watched);
    if (!watched.rests) continue;
    const met = checkCords(one, state.places, state, start, start);
    if (!met.success) return met;

    const { speeds, rigids } = carryAll(moving, state, start);
    const momenta: Float64Array = readMomenta(moving.rigids, rigids, start);
    return {
      success: true,
      value: {
        ...state, bases, attitudesBefore: state.attitudes, speeds, before: state.places, past: speeds, rates: new Float64Array(speeds.length),
        rigids, rigidsBefore: rigids, momenta, momentaBefore: momenta, gains: new Float64Array(state.gains.length), turnsBefore: state.turns,
        step: 0, calm: 0, rest: state.places, rigidsRest: rigids, since: start,
      },
    };
  }
  let fastest: number = 0;
  for (const [all, stride, first] of [[state.speeds, 3, 0], [state.rigids, STATE, 7]] as const)
    for (let at: number = first; at < all.length; at += stride) fastest = Math.max(fastest, Math.sqrt(all[at] ** 2 + all[at + 1] ** 2 + all[at + 2] ** 2));
  return refuseInfluence(LOOSE, "undecided", fastest, `everything at rest within ${LONGEST} seconds`, `At second ${start} the loose parts do not come to rest: something still moves with ${fastest} metres per second.`, "Give the state at the begin, or something on which they can rest.");
}

/**
 * Let each cord move with the root of its body and each link with what carries it, as if both
 * were rigid with it.
 */
function carryAll(moving: ILooseCase, state: ILooseState, second: number): Pick<ILooseState, "speeds" | "rigids"> {
  const speeds: Float64Array = new Float64Array(state.speeds.length);
  for (const { index, first, count } of moving.cords) {
    const { place, attitude } = moving.props.bodies[index].pieces!;
    const root: Float64Array = new Float64Array(FRAME);
    readMoveFrame({ place: place!, attitude: attitude! }, second, root, 0);
    for (let point: number = first; point < first + count; ++point) speeds.set(readSpeed(root, state.places.subarray(3 * point, 3 * point + 3)), 3 * point);
  }
  readTies(moving, second, "right", state.places, speeds);
  const rigids: Float64Array = state.rigids.slice();
  for (const { child, parent, mover } of moving.joints) {
    const carrier: Float64Array = parent < 0 ? readMover(moving.movers[mover], null, second, "right") : readRigidFrame(moving.rigids, rigids, parent, second);
    const at: number = STATE * child;
    rigids.set(readSpeed(carrier, rigids.subarray(at, at + 3)), at + 7);
    rigids.set(carrier.subarray(FRAME - 3), at + 10);
  }
  return { speeds, rigids };
}
