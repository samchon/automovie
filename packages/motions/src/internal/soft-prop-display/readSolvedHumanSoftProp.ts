import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";
import { findHumanProp } from "../action-placement";
import {
  refuseRigidHumanPerformanceProp as refuseRigid,
} from "../human-performance-reading/refuseRigidHumanPerformanceProp";

/** Read the previously prepared soft result or tell the author why the prop cannot supply it. */
export function readSolvedHumanSoftProp(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanPerformanceSoft.ISolved {
  const found: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(state, subject);
  if (found?.soft !== undefined) return found.soft;
  if (found?.prop.soft === undefined) throw refuseRigid(state, subject);
  throw new Error(`Soft prop ${subject} has not been prepared`);
}
