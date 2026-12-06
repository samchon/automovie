import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import type { IWalkStrideFlight } from "./IWalkStrideFlight";
import { walkStrideToesOf as toesOf } from "./walkStrideToesOf";

/**
 * Find the incoming gait's first ground plant in the displayed outgoing
 * contact schedule. A double-unplanted non-gait pose has no gait landmark.
 *
 * An entry foot in the air uses its carried pose and velocity for the first swing.
 * It lands one period after the supported foot's stance began. The previous stance time follows pelvis progress past its heel-strike lead, capped by the cruise stance and period.
 */
export function walkStrideFlight(
  entry: IAutoMovieMotionHumanEntryState,
): IWalkStrideFlight | undefined {
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = entry.from;
  if (
    from?.family !== "run" ||
    entry.feet.left.planted ||
    entry.feet.right.planted
  )
    return undefined;
  let next: IAutoMovieMotionHumanPreparedContact | undefined;
  for (const contact of from.motion.contacts)
    if (
      contact.kind === "plant" &&
      contact.support.kind === "ground" &&
      (contact.part === "leftFoot" || contact.part === "rightFoot") &&
      contact.start > from.share &&
      (next === undefined || contact.start < next.start)
    )
      next = contact;
  if (next === undefined) return undefined;
  const base: IAutoMovieMotionHumanPreparedPosture | undefined =
    from.motion.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedPosture =>
        track.type === "posture" && track.slot === 0,
    );
  if (base === undefined) return undefined;
  const side: AutoMovieHumanSide =
    next.part === "leftFoot" ? "left" : "right";
  const leg: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
  const posture: IAutoMovieMotionHumanPosture = base.read(
    next.start * from.motion.end,
  );
  const planted: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
  return {
    side,
    remaining: (next.start - from.share) * from.motion.end,
    ...(planted?.rotation === undefined
      ? {}
      : {
          landing: {
            placement: { ankle: planted.point, rotation: planted.rotation },
            toes: toesOf(posture, side),
            ...(planted.contact === undefined
              ? {}
              : { contact: planted.contact }),
          },
        }),
  };
}
