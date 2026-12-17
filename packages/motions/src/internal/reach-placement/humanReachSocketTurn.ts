import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HUMAN_REACH_GRIP_FRAME } from "./HUMAN_REACH_GRIP_FRAME";
import { HUMAN_REACH_SOCKET_FRAME } from "./HUMAN_REACH_SOCKET_FRAME";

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
 * socket, and on a target taking either socket's axes, even after a turn
 * or a translation. A mirror reverses X to restore handedness. Other targets
 * and effectors keep their frames as given, including a partner's palm, a
 * patch of a point or person aim, a mirror of a socket, and a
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
  if (target.type === "world") return HUMAN_REACH_SOCKET_FRAME in target;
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
  if (target.type === "between")
    return target.axes === "world" || target.axes === "root"
      ? false
      : socketed(context, target[target.axes ?? "a"]);
  return (target.type === "offset" ||
    target.type === "turn") &&
    socketed(context, target.of);
}
