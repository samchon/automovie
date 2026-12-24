import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { carrySpeeds } from "./carrySpeeds";
import { checkCords } from "./checkCords";
import { checkStability } from "./checkStability";
import { comeToRest } from "./comeToRest";
import { createState } from "./createState";
import { endBase } from "./endBase";
import { fitReach } from "./fitReach";
import { layStart } from "./layStart";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readMomenta } from "./readMomenta";
import { restoreLengths } from "./restoreLengths";
import { standStill } from "./standStill";
import { tellFaults } from "./tellFaults";
import { turnLaps } from "./turnLaps";
import { turnMarks } from "./turnMarks";

/** Seconds after which nothing has settled. A part of 10 metres falls to its lowest place six times in them. */
const LONGEST: number = 10;

/**
 * Let everything come to rest while what leads stands as it does at the first second, and
 * give each part the speed of what holds it.
 *
 * What does not come to rest begins where it was laid, because where it goes it may go on for ever.
 */
export function settleLoose(moving: ILooseCase, budget: { left: number }): ILooseState {
  const { report, props } = moving;
  const { start } = props.interval;
  const one: ILooseCase = standStill(moving, start);
  // A part has the shapes that it got before, and stands in the one of this second.
  let bases: Float64Array = moving.rest;
  for (const { during: { end } } of props.changes.flatMap((change) => (change.type === "shape" && change.during.end <= start ? [change] : [])).sort((a, b) => a.during.end - b.during.end))
    bases = endBase(moving, bases, end);
  const laid: ILooseState = createState(one, layStart(one, start), start, readBase(moving, bases, start));
  const span: ILooseSpan = prepareSpan(one, start, start + LONGEST, laid);
  const wide: Float64Array = fitReach(one, span, laid, [start]);
  const begin: ILooseState = { ...laid, lengths: wide, ...turnMarks(one, span, laid, start, true), laps: turnLaps(one, span, laid, start, true) };

  const { state: found, span: holds, moves, frames } = comeToRest(one, span, begin, start, LONGEST, budget);
  tellFaults(one, frames, " on the way to the rest");
  if (moves !== null)
    report.tell("undecided", moves, `everything at rest within ${LONGEST} seconds`, `At second ${start} the loose parts do not come to rest${budget.left < 0 ? " before the operations are used up" : ""}: something still moves with ${moves} metres per second. They begin where they were laid.`, "Give the state at the begin, or something on which they can rest.");
  const state: ILooseState = moves === null ? found : begin;
  checkCords(one, state, start);
  if (moves === null) checkStability(one, holds, state, start, LONGEST, budget);

  const { speeds, rigids } = carrySpeeds(moving, state, start);
  const momenta: Float64Array = readMomenta(moving.rigids, rigids, start);
  return {
    ...state, bases, lengths: restoreLengths(state.lengths, laid.lengths, wide), attitudesBefore: state.attitudes, speeds, before: state.places, past: speeds, rates: new Float64Array(speeds.length),
    rigids, rigidsBefore: rigids, momenta, momentaBefore: momenta, gains: new Float64Array(state.gains.length), turnsBefore: state.turns,
    step: 0, calm: 0, rest: state.places, rigidsRest: rigids, since: start,
  };
}
