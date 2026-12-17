import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { readRoundPropSphere } from "./readRoundPropSphere";
import { settleFrameTargetNumber } from "./settleFrameTargetNumber";

/**
 * Measure a distance stated in body measures, round props' radii and metres.
 *
 * @param axis The distance's address, for the findings.
 */
export function measureFrameTargetDistance(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  distance: IAutoMovieMotionFrameTargetProportional.ILength,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  let measure: IAutoMovieBodyMeasure = context.body.measure;
  if (distance.person !== undefined && distance.person !== context.subject) {
    const person: ReturnType<typeof readHumanPerformerBinding> =
      readHumanPerformerBinding(context, distance.person);
    if (!person.success) return person;
    measure = person.value.body.measure;
  }
  let metres: number = distance.metres ?? 0;
  for (const [name, share] of Object.entries(distance.shares ?? {}))
    metres += share * measure[name as keyof IAutoMovieBodyMeasure];
  for (const [prop, share] of Object.entries(distance.radii ?? {})) {
    const sphere: ReturnType<typeof readRoundPropSphere> = readRoundPropSphere(
      context,
      prop,
      `${axis}.radii`,
    );
    if (!sphere.success) return sphere;
    metres += share * sphere.value.radius;
  }
  if (distance.factor === undefined) return { success: true, value: metres };
  const factor: ReturnType<typeof settleFrameTargetNumber> =
    settleFrameTargetNumber(context, `${axis}.factor`, distance.factor);
  return factor.success
    ? withContactWarnings(
        { success: true, value: metres * factor.value },
        factor,
      )
    : factor;
}
