import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedomHeld } from "../../contact-freedom/prepareHumanContactFreedomHeld";
import { prepareHumanContactFreedomPoint } from "../../contact-freedom/prepareHumanContactFreedomPoint";
import { inspectHumanMargin } from "../../prepared-motion-travel/inspectHumanMargin";
import { prepareTravelHumanCurve } from "../../prepared-motion-travel/prepareTravelHumanCurve";
import { prepareReadPreparedLimbFrame } from "../../prepared-track-sampling/prepareReadPreparedLimbFrame";

/**
 * Bound the socket's motion relative to its handle before the arm closes.
 * A rigid carrier cancels. Rotation moves the socket about the track pivot,
 * not about the origin of the hand. The distance to an allowed line segment
 * and the angle to the set of rotations about a fixed axis are 1-Lipschitz.
 * The displayed joint projection is checked independently at the witnesses.
 */
export function inspectPushGrip(
  track: IAutoMovieMotionHumanPreparedLimb,
  grip: { point: IAutoMovieVector3; rotation: IAutoMovieQuaternion; contact: IAutoMovieVector3 },
  freedom: IAutoMovieMotionContactFreedom | undefined,
): (start: number, end: number) => ReturnType<typeof inspectHumanMargin> {
  const read = prepareReadPreparedLimbFrame(track);
  const place = prepareTravelHumanCurve(track.position);
  const turn = prepareTravelHumanCurve(track.rotation);
  const lever = track.pivot === undefined
    ? AutoMovieCoreVector3.length(grip.contact)
    : AutoMovieCoreVector3.distance(grip.contact, track.pivot);
  const target = prepareHumanContactFreedomPoint(
    grip.point,
    grip.rotation,
    freedom,
  );
  const held = prepareHumanContactFreedomHeld(freedom);
  const { SITE, SITE_ATTITUDE } = AutoMovieCoreFilmTolerance;
  const scale = SITE / (SITE_ATTITUDE * Math.PI / 180);
  function room(time: number): number {
    const wrist = read(time);
    const socket = AutoMovieCoreRigidTransform.preparePoint(wrist)(
      grip.contact,
    );
    const gap = AutoMovieCoreVector3.distance(
      socket,
      target(socket, wrist.rotation),
    );
    const angle = AutoMovieCoreQuaternion.angle(
      wrist.rotation,
      held(grip.rotation, wrist.rotation),
    );
    return SITE - Math.max(gap, angle * scale);
  }
  function travel(a: number, b: number): number {
    const arc = turn(a, b);
    // The Bernstein diameter covers either endpoint to any interior
    // instant. Cover both legs of the endpoint-sum test.
    return 2 * Math.max(place(a, b) + arc * lever, arc * scale);
  }
  return (start, end) => inspectHumanMargin(start, end, room, travel, 1e-9);
}
