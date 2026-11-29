import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * Resolve a worn object's frame on its wearer's own body.
 *
 * An object worn beside the body names a point it keeps off its wearer
 * (`IPlaygroundComposition.IWorn.clear`): the authored offset is moved along
 * that point's horizontal direction from the bone until the point stands the
 * standoff beyond the bone's colliders in that direction, the colliders'
 * support distance read exactly. A sheath authored once then hangs at each
 * wearer's own hip: on a fixed offset from the hips bone it lay in a broad
 * pelvis and stood off a narrow one.
 *
 * @param worn The authored wear.
 * @param body The wearer's body.
 * @returns The wear as the performance takes it, its offset on this body.
 */
export function playgroundWornClear(
  worn: IPlaygroundComposition.IWorn,
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanProp.IWorn {
  const offset: IAutoMovieMotionHumanProp.IWorn["offset"] = {
    position: { ...worn.offset.position },
    rotation: { ...worn.offset.rotation },
  };
  const bone: IAutoMovieMotionHumanProp.IWorn["bone"] =
    worn.bone as IAutoMovieMotionHumanProp.IWorn["bone"];
  if (worn.clear === undefined) return { subject: worn.subject, bone, offset };
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    offset.position,
    AutoMovieEngineQuaternion.rotateVector(offset.rotation, worn.clear.point),
  );
  const level: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
  const segment: IAutoMoviePhysicalSegment | undefined =
    body.profile.segments.find(
      (candidate: IAutoMoviePhysicalSegment): boolean =>
        candidate.bone === worn.bone,
    );
  if (segment === undefined || AutoMovieEngineVector3.length(level) === 0)
    throw new Error(
      `The worn object of ${worn.subject} keeps a point off the ${worn.bone}, which needs the bone's colliders and a point beside it`,
    );
  // The bone's colliders in its own posed frame: its rest turn on the bone.
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(level);
  let surface: number = -Infinity;
  for (const shape of segment.shapes)
    surface = Math.max(
      surface,
      AutoMovieEnginePhysics.physicalShapeSpan(
        { position: { x: 0, y: 0, z: 0 }, rotation: segment.neutral.rotation },
        shape,
        direction,
      )[1],
    );
  const along: number =
    surface +
    worn.clear.standoff -
    AutoMovieEngineVector3.dot(level, direction);
  return {
    subject: worn.subject,
    bone,
    offset: {
      position: AutoMovieEngineVector3.addScaled(
        offset.position,
        direction,
        along,
      ),
      rotation: offset.rotation,
    },
  };
}
