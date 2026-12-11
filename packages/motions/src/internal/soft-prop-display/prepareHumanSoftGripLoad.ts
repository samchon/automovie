import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { bindHumanSoftGripLoad } from "./bindHumanSoftGripLoad";
import { readSolvedHumanSoftProp } from "./readSolvedHumanSoftProp";

/** Read a gripping hand's compliant load in world newtons, held over each solver step. */
export function prepareHumanSoftGripLoad(
  state: IHumanPerformanceState,
  subject: string,
  person: string,
  side: AutoMovieHumanSide,
): IAutoMovieResult<(t: number) => IAutoMovieVector3, IAutoMovieMotionError, ((t: number) => IAutoMovieVector3) | null> {
  const solved = readSolvedHumanSoftProp(state, subject);
  if (!solved.success && solved.value === null) return { ...solved, value: null };
  return { ...solved, value: bindHumanSoftGripLoad(solved.value, person, side) };
}
