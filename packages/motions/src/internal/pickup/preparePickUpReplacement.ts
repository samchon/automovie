import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import { readPreparedHumanPlan } from "../action-preparation/readPreparedHumanPlan";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { planCalibratedPickUpGrasp } from "./planCalibratedPickUpGrasp";

/**
 * Resolve a stationary alternative while its clock can still stretch.
 *
 * A refused arm can leave a preview without a contact. Its preparation
 * carries the original pace error that identifies the failed arm group.
 */
export function preparePickUpReplacement(
  candidate: ReturnType<typeof planCalibratedPickUpGrasp>,
): ReturnType<typeof planCalibratedPickUpGrasp> {
  if (!candidate.success || candidate.value === undefined) return candidate;
  const traced: IAutoMovieMotionHumanActionPlan = candidate.value;
  const fitted: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(
    traced,
  );
  if (!fitted.success)
    return withContactWarnings({ ...fitted, value: null }, candidate);
  const { prepare: _prepare, ...plan } = fitted.value;
  if (
    plan.contact === undefined ||
    !plan.events.some((event) => event.name === "gripClosed")
  )
    return withContactWarnings({ success: true, value: undefined }, candidate, fitted);
  // The digit check belongs to the grasp and wraps the deferred arm plan.
  const value: IAutoMovieMotionHumanActionPlan = traced.verifyDisplayed === undefined
    ? plan
    : { ...plan, verifyDisplayed: traced.verifyDisplayed };
  return withContactWarnings({ success: true, value }, candidate, fitted);
}
