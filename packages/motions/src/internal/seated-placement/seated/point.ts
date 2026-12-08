import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { DEPTH_CLEAR as SEATED_DEPTH_CLEAR } from "./DEPTH_CLEAR";
import type { IRest } from "./IRest";
import { KNEE_CLEAR as SEATED_KNEE_CLEAR } from "./KNEE_CLEAR";
import { offset as seatedOffset } from "./offset";

/*
 * The geometry every seat law shares: where on a seat the body's seat socket
 * rests, the root that puts it there under a trunk pitch, whether a seat suits
 * the body, and the hands resting on the thighs.
 *
 * A seat is given as the sitting surface's frame the way an
 * `IAutoMovieAffordance` of kind `seat` states it: a world point at the middle
 * of the front edge, the heading the sitter faces, an optional depth back from
 * the edge and an optional backrest height. Sitting brings the body's `seat`
 * socket (under the ischial tuberosities) onto the seat; everything else
 * follows by inverse kinematics and the trunk's pitch.
 *
 * The socket rests `thigh - 0.05 m` behind the edge, corrected by the socket's
 * own offset from the hip joints, so with a level thigh the knee stands 5 cm
 * ahead of the front edge and the thigh is supported almost to the knee
 * (provisional clearance; seating standards keep the seat shorter than the
 * buttock-to-popliteal length); a shallower seat moves the socket forward to 2
 * cm inside its depth.
 *
 * A seat is sat on with both feet on the floor when its height above the floor
 * under the feet (the ground, or the floor of a prop they stand on, as a
 * boat's) lies within 0.8 to 1.2 of the popliteal height, the ratio the
 * campaign sets: a lower seat needs more trunk flexion and a longer rise
 * (Janssen, Bussmann and Stam 2002, Phys Ther 82:866) and is refused. A higher
 * one is a high seat: a bar stool, a saddle, a wall. The feet leave the floor
 * for its rests or hang, and the body gets onto it by a step up or a swing of a
 * leg. The popliteal height is the knee joint's height less the thigh's radius,
 * where the thigh's underside meets a level seat.
 */

/**
 * Where the seat socket goes when seated, world metres: back from the front
 * edge as the class comment states, and raised above the surface by however
 * far the thighs' undersides hang below the socket at rest, since a seated
 * body bears on whichever is lower, the ischial tuberosities or the backs of
 * the thighs, and neither may sink into the seat.
 * Parameter body: The body.
 * Parameter seat: The seat.
 * Returns: The socket's seated point.
 */
export function point(
  body: IRest & {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "thigh" | "thighRadius"
    >;
  },
  seat: IAutoMovieMotionHumanSeated.ISeat,
): IAutoMovieVector3 {
  const socket: IAutoMovieVector3 = seatedOffset(body);
  const hipJoint: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  let back: number = body.measure.thigh - SEATED_KNEE_CLEAR + hipJoint.z - socket.z;
  if (seat.depth !== undefined)
    back = Math.min(back, seat.depth - SEATED_DEPTH_CLEAR);
  const lift: number = Math.max(
    0,
    socket.y - (hipJoint.y - body.measure.thighRadius),
  );
  // On a tipped or tilted seat, as a saddle on a grade, the place lies along the surface.
  if (seat.pitch !== undefined || seat.roll !== undefined)
    return AutoMovieEngineVector3.add(
      seat.at,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({
          yaw: seat.yaw,
          pitch: seat.pitch ?? 0,
          roll: seat.roll ?? 0,
        }),
        { x: 0, y: lift, z: -back },
      ),
    );
  return prepareHumanFramePoint({ origin: seat.at, yaw: seat.yaw })({
    x: 0,
    y: lift,
    z: -back,
  });
}
