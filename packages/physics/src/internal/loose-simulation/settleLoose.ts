import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { boundPoints } from "./boundPoints";
import { carrySpeeds } from "./carrySpeeds";
import { comeToRest } from "./comeToRest";
import { createState } from "./createState";
import { fitReach } from "./fitReach";
import { layBases } from "./layBases";
import { layStart } from "./layStart";
import { measureApart } from "./measureApart";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { readMomenta } from "./readMomenta";
import { restoreLengths } from "./restoreLengths";
import { standStill } from "./standStill";
import { tellFaults } from "./tellFaults";
import { turnLaps } from "./turnLaps";
import { turnMarks } from "./turnMarks";

/**
 * Let everything come to rest while what leads stands as it does at the first second, and
 * give each part the speed of what holds it.
 *
 * What does not come to rest begins as it stands after the time to settle. If it went farther than its own size it goes
 * on for ever, so it begins where it was laid.
 */
export function settleLoose(
  moving: ILooseCase,
  budget: { left: number },
): ILooseState {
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
  const longest: number = readLongest(one, size);
  const span: ILooseSpan = prepareSpan(one, start, start + longest, laid);
  const wide: Float64Array = fitReach(one, span, laid, [start]);
  const begin: ILooseState = {
    ...laid,
    lengths: wide,
    ...turnMarks(one, span, laid, start, true),
    laps: turnLaps(one, span, laid, start, true),
  };

  const { state: found, moves, frames } = comeToRest(
    one,
    span,
    begin,
    start,
    longest,
    budget,
  );
  tellFaults(one, frames, " on the way to the rest");
  const gone: boolean = moves !== null && measureApart(one, found, laid) > size;
  if (moves !== null)
    report.tell("undecided", moves, `everything at rest within ${longest} seconds`, `At second ${start} the loose parts do not come to rest${budget.left < 0 ? " before the operations are used up" : ""}: something still moves with ${moves} metres per second. They begin ${gone ? "where they were laid" : "as they stand then"}.`, "Give the state at the begin, or something on which they can rest.");
  const state: ILooseState = gone ? begin : found;

  const { speeds, rigids } = carrySpeeds(moving, state, start);
  const momenta: Float64Array = readMomenta(moving.rigids, rigids, start);
  return {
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
  };
}

/** Seconds that everything gets to settle, however small it is. */
const LEAST: number = 1;

/** How often the largest part may fall by its own size before nothing has settled. One metre does so in about three seconds. */
const FALLS: number = 7;

/** Read how many seconds everything gets to settle, by the time in which its largest part falls by its own size. */
function readLongest(
  { props: { gravity } }: Pick<ILooseCase, "props">,
  size: number,
): number {
  const pull: number = Math.sqrt(
    gravity.x ** 2 + gravity.y ** 2 + gravity.z ** 2,
  );
  return pull === 0 ? LEAST : Math.max(LEAST, FALLS * Math.sqrt((2 * size) / pull));
}

/** Read the size of the largest part, metres. A cord has its length, and bodies on joints all of theirs together. */
function readSize(
  { matters, cords, lengths, rest, rigids }: ILooseCase,
): number {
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
      return Math.sqrt((box[3] - box[0]) ** 2 + (box[4] - box[1]) ** 2 + (box[5] - box[2]) ** 2);
    }),
    // Bodies on joints may hang below each other.
    rigids.reduce((sum, { reach }) => sum + 2 * reach, 0),
  );
}
