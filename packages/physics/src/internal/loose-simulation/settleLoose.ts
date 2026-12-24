import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { carrySpeeds } from "./carrySpeeds";
import { checkCords } from "./checkCords";
import { checkReach } from "./checkReach";
import { checkStability } from "./checkStability";
import { comeToRest } from "./comeToRest";
import { createState } from "./createState";
import { endBase } from "./endBase";
import { layStart } from "./layStart";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readMomenta } from "./readMomenta";
import { standStill } from "./standStill";
import { turnMarks } from "./turnMarks";

/** Seconds after which nothing has settled. A part of 10 metres falls to its lowest place six times in them. */
const LONGEST: number = 10;

/**
 * Let everything come to rest while what leads stands as it does at the first second, and
 * give each part the speed of what holds it.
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
  const begin: ILooseState = createState(one, laid.value, start, readBase(moving, bases, start));
  const span = prepareSpan(one, start, start + LONGEST, begin);
  if (!span.success) return span;
  const reached = checkReach(one, span.value, begin.places, begin.rigids, begin.lengths, start);
  if (!reached.success) return reached;
  const marks = turnMarks(one, span.value, begin, start, true);
  if (!marks.success) return marks;

  const found = comeToRest(one, span.value, { ...begin, ...marks.value }, start, LONGEST, budget);
  if (!found.success) return found;
  const { state, span: holds, moves } = found.value;
  if (moves !== null)
    return refuseInfluence(LOOSE, "undecided", moves, `everything at rest within ${LONGEST} seconds`, `At second ${start} the loose parts do not come to rest: something still moves with ${moves} metres per second.`, "Give the state at the begin, or something on which they can rest.");
  const met = checkCords(one, state.places, state, start, start);
  if (!met.success) return met;
  const stands = checkStability(one, holds, state, start, LONGEST, budget);
  if (!stands.success) return stands;

  const { speeds, rigids } = carrySpeeds(moving, state, start);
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
