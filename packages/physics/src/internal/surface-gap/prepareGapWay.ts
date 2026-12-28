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
  const unbent: boolean = slots.every(isUnbent);
  const turn: () => IGapTurn | null = once(() =>
    readGapTurn(first.extent, first.place, last.place),
  );
  return {
    slots,
    unsure: Math.max(
      ...slots.map(({ error, extent, place }): number => error + boundGapRounding(extent, place)),
    ),
    unbent,
    turn,
    arc: once(() => (unbent ? measureTurnArc(turn()) : 0)),
    sweep: once(() => sweepGapWay(slots)),
  };
}

/** Work something out when it is first asked for, and keep it. */
function once<T>(make: () => T): () => T {
  const held: T[] = [];
  return (): T => {
    if (held.length === 0) held.push(make());
    return held[0]!;
  };
}
