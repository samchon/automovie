import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { readSolvedHumanSoftProp } from "./readSolvedHumanSoftProp";

/** Read a gripping hand's compliant load in world newtons, held over each solver step. */
export function prepareHumanSoftGripLoad(
  state: IHumanPerformanceState,
  subject: string,
  person: string,
  side: AutoMovieHumanSide,
): (t: number) => IAutoMovieVector3 {
  const { loads, dt, hands: bearing }: IAutoMovieMotionHumanPerformanceSoft.ISolved =
    readSolvedHumanSoftProp(state, subject);
  const hand: number = bearing.findIndex(
    (each: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
      each.person === person && each.side === side,
  );
  return (t: number): IAutoMovieVector3 =>
    loads[Math.max(0, Math.min(loads.length - 1, Math.floor(t / dt)))]?.[
      hand
    ] ?? { x: 0, y: 0, z: 0 };
}
