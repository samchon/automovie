import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3 } from "@automovie/interface";
import { readHumanAffordanceSpan } from "../../authoring/internal/readHumanAffordanceSpan";

/**
 * The displacement of a site along a prop's contact, at a time.
 * Parameter context: The action's context, which reads the prop.
 * Parameter subject: The prop's subject id.
 * Parameter id: The contact's id, one of the prop's affordances.
 * Parameter share: How far along the contact from its middle, a share of its
 * length in [-0.5, 0.5].
 * Returns: For a time, the displacement from the contact's middle,
 * world metres.
 * When the share lies outside [-0.5, 0.5], or the prop
 * declares no such contact or no length for it.
 */
export function prepareHumanTouchSiteSpan(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  id: string,
  share: number,
): (t: number) => IAutoMovieVector3 {
  const { read, found, distance }: ReturnType<typeof readHumanAffordanceSpan> = readHumanAffordanceSpan(
    context,
    subject,
    id,
    share,
  );
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    found.frame.rotation,
    { x: distance, y: 0, z: 0 },
  );
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(read.frame(t).rotation, local);
}
