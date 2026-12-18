import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanPropGripSphere } from "../prop-contact/humanPropGripSphere";

/**
 * Find the sphere that makes a prop round, in the prop's own frame.
 *
 * It is the prop's only collider, or the one its round grip describes.
 */
export function readRoundPropSphere(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  subject: string,
  axis: string,
): IAutoMovieResult<IAutoMovieMotionPropLaunch.ISphere, IAutoMovieMotionError, null> {
  const bound: IAutoMovieResult<IAutoMovieMotionHumanPropReader, IAutoMovieMotionError, null> =
    readHumanPropBinding({ prop: context.prop }, subject);
  if (!bound.success) return bound;
  const prop: IAutoMovieMotionHumanProp = bound.value.prop;
  const only: NonNullable<typeof prop.shapes>[number] | undefined =
    prop.shapes?.length === 1 ? prop.shapes[0] : undefined;
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined =
    only?.kind === "sphere"
      ? { centre: only.transform.position, radius: only.radius }
      : humanPropGripSphere(prop);
  return sphere === undefined
    ? refuseHumanMotion({
        kind: "parameter",
        axis,
        value: subject,
        performer: context.subject,
        reason: `${subject} is not round: no single sphere gives it a radius`,
        fix: "name a ball, or a prop whose round grip is one sphere",
      })
    : { ...bound, value: sphere };
}
