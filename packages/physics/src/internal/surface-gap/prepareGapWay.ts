import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapTurn } from "./IGapTurn";
import type { IGapWay } from "./IGapWay";
import { boundGapRounding } from "./boundGapRounding";
import { isUnbent } from "./isUnbent";
import { measureTurnArc } from "./measureTurnArc";
import { readGapTurn } from "./readGapTurn";
import { sweepGapWay } from "./sweepGapWay";

/** Join the two ends of a surface on its way. */
export function prepareGapWay({
  from,
  to,
}: AutoMoviePhysicsSurfaceGap.IWayProps): IGapWay {
  const first: ICrossingSlot = (from as ICrossingSurface).slot;
  const last: ICrossingSlot = (to as ICrossingSurface).slot;
  const slots: readonly [ICrossingSlot, ICrossingSlot] = [first, last];
  const unbent: boolean = isUnbent(first) && isUnbent(last);
  const unsure: number = Math.max(
    first.error + boundGapRounding(first.extent, first.place),
    last.error + boundGapRounding(last.extent, last.place),
  );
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
  return {
    slots,
    unsure,
    unbent,
    turn: readTurn,
    arc: (): number | null => {
      if (!arcReady) {
        arcValue = unbent ? measureTurnArc(readTurn()) : 0;
        arcReady = true;
      }
      return arcValue;
    },
    sweep: (): ReturnType<typeof sweepGapWay> => {
      sweepValue ??= sweepGapWay(slots);
      return sweepValue;
    },
  };
}
