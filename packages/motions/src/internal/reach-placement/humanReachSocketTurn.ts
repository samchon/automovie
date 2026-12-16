import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HUMAN_REACH_GRIP_FRAME } from "./HUMAN_REACH_GRIP_FRAME";

/** A quarter turn about +Y, carrying +Z onto +X. */
const SOCKET_TURN: IAutoMovieQuaternion = Object.freeze({
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
});

/**
 * The turn that lays a hand goal's effector frame on a body socket's surface
 * frame, or none.
 *
 * A socket's surface frame has +Y on the socket's normal and +X on its
 * forward (`IAutoMovieMotionFrameTarget`), while the arm planner lays a hand
 * surface's forward on its effector frame's +Z. Composed after the target and
 * the goal's offset, and before a contact's half turn, this quarter turn about
 * +Y puts the effector's +Z on the socket's +X, so `frame` lays the hand's
 * surface on the socket as the socket lies and `contact` faces it with the
 * forward kept. It applies to a hand on an arm's `hang` or `carry` place (the
 * grip socket of the hung or carrying arm), on the performer's own palm
 * socket, and on an offset or tangent patch of either. A patch translates
 * the origin without changing its source frame's axes. Every other target
 * and effector keeps its frame as given, including a partner's palm, a
 * patch of a point or person aim, a `turn` or `mirror` of a socket, and a
 * held, elbow or forearm effector.
 *
 * @param context The acting performer.
 * @param goal The goal.
 * @returns The quarter turn, or `undefined` where none applies.
 */
export function humanReachSocketTurn(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
): IAutoMovieQuaternion | undefined {
  return goal.effector.type === "hand" &&
    !(HUMAN_REACH_GRIP_FRAME in goal.effector) &&
    socketed(context, goal.target)
    ? SOCKET_TURN
    : undefined;
}

function socketed(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): boolean {
  if (target.type === "place")
    return (
      (target.name === "hang" || target.name === "carry") &&
      (target.limb ?? "arm") === "arm"
    );
  if (target.type === "site")
    return (
      (target.entity === undefined || target.entity === context.subject) &&
      (target.site === "palmLeft" || target.site === "palmRight")
    );
  if (target.type === "surfacePatch")
    return !("kind" in target.of) && socketed(context, target.of);
  return target.type === "offset" && socketed(context, target.of);
}
