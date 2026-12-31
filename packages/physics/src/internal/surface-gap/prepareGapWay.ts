import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapTurn } from "./IGapTurn";
import type { IGapWay } from "./IGapWay";
import { boundGapRounding } from "./boundGapRounding";
import { isUnbent } from "./isUnbent";
import { measureTurnArc } from "./measureTurnArc";
import { readGapTurn } from "./readGapTurn";
import { reverseGapTurn } from "./reverseGapTurn";
import { sweepGapWay } from "./sweepGapWay";

/** Join the two ends of a surface on its way. */
export function prepareGapWay({
  from,
  to,
  straying,
}: AutoMoviePhysicsSurfaceGap.IWayProps): IGapWay {
  const first: ICrossingSlot = (from as ICrossingSurface).slot;
  const last: ICrossingSlot = (to as ICrossingSurface).slot;
  const slots: readonly [ICrossingSlot, ICrossingSlot] = [first, last];
  const unbent: boolean = isUnbent(first) && (first === last || isUnbent(last));
  const startRound: number = roundingOf(first);
  const endRound: number = first === last ? startRound : roundingOf(last);
  const startError: number = upperSum(first.error, startRound);
  const unsure: number = first === last ? startError : Math.max(startError, upperSum(last.error, endRound));
  let reverse: IGapTurn | undefined;
  let turnReady: boolean = false;
  let turnValue: IGapTurn | null = null;
  let arcReady: boolean = false;
  let arcValue: number | null = null;
  let sweepValue: ReturnType<typeof sweepGapWay> | undefined;
  const readTurn = (): IGapTurn | null => {
    if (!turnReady) {
      turnValue = readGapTurn(first.extent, first.place, last.place);
      turnReady = true;
    }
    return turnValue;
  };
  const readArc = (): number | null => {
    if (!arcReady) {
      // Under pure translation every point follows its chord exactly.
      let turns: boolean = false;
      if (unbent && first !== last)
        for (let i = 0; i < 9; ++i)
          if (first.place[i] !== last.place[i]) {
            turns = true;
            break;
          }
      arcValue = turns ? measureTurnArc(readTurn()) : 0;
      arcReady = true;
    }
    return arcValue;
  };
  return {
    slots,
    unsure,
    rounding: Math.max(startRound, endRound),
    unbent,
    turn: readTurn,
    reverse: () => {
      const turn: IGapTurn | null = readTurn();
      return turn === null ? null : (reverse ??= reverseGapTurn(turn));
    },
    arc: (): number | null => straying ?? readArc(),
    stray: (): number | null => {
      if (straying === undefined) return 0;
      const arc: number | null = readArc();
      return arc === null ? null : upperSum(straying, arc);
    },
    sweep: (): ReturnType<typeof sweepGapWay> => {
      sweepValue ??= sweepGapWay(slots);
      return sweepValue;
    },
  };
}

/** A surface without triangles has no point to misplace, and its box is infinite. */
function roundingOf({ shape, extent, place }: ICrossingSlot): number {
  return shape.stated.indices.length === 0 ? 0 : boundGapRounding(extent, place);
}
