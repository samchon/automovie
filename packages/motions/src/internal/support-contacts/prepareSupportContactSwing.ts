import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SupportContactForm } from "./SupportContactForm";

/**
 * The target of a part stepping from one contact to another, at the top of
 * its swing: over the middle of the step, lifted by a stepping limb's rise
 * (`crawl.LIFT`) above the higher end, its surface facing as it will bear.
 * Where only one end has a place the swing rises over it; where neither has,
 * the part swings free.
 * Parameter form: The plan's contact forms (`prepareForm`) for its body.
 * Parameter to: The contact it steps to.
 * Parameter rise: How high the swing clears the higher end, metres.
 * Returns: The fit's target, or null for a step with no place, by where it
 * leaves and where it sets down, world metres, no place when null, and a
 * caller-owned world waypoint that clears the obstacle, when given.
 */
export function prepareSupportContactSwing(
  form: SupportContactForm,
  to: IAutoMovieMotionHumanSupport.IContact,
  rise: number,
): (
  from: IAutoMovieVector3 | null,
  onto: IAutoMovieVector3 | null,
  via?: IAutoMovieVector3,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget | null {
  const bear: ReturnType<SupportContactForm> = form({ ...to, kind: "bear" });
  return (from, onto, via) => {
    if (via !== undefined) return bear(via).target;
    const a: IAutoMovieVector3 | null = from ?? onto;
    const b: IAutoMovieVector3 | null = onto ?? from;
    if (a === null || b === null) return null;
    const top: IAutoMovieVector3 = {
      x: (a.x + b.x) / 2,
      y: Math.max(a.y, b.y) + rise,
      z: (a.z + b.z) / 2,
    };
    return bear(top).target;
  };
}
