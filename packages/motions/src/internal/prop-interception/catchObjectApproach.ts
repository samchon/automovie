import { AutoMovieEngineGravity, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCatchObject, IAutoMovieMotionHumanFrame, IAutoMovieMotionHumanPlacedAction, IAutoMovieMotionHumanThrowObjectLaunch, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanBall } from "../ballStrike/prepareHumanBall";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import type { ICatchObjectInterception } from "./ICatchObjectInterception";
import { CATCH_APPROACH_REACH } from "./CATCH_APPROACH_REACH";
import { CATCH_TOSS_HEIGHT } from "./CATCH_TOSS_HEIGHT";
import { meetFlight } from "./meetFlight";
import { tossFlight } from "./tossFlight";
import { preparePath as throwObjectLaunchPreparePath } from "../throwing/throw-object-launch/preparePath";

/**
 * Find where and when the hands meet the partner's launch.
 *
 * The flight follows the ball centre. For a self-toss the catch meets its
 * descent at chest height. For other throws it meets the first point in arm's reach.
 */
export function catchObjectApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
  frame: IAutoMovieMotionHumanFrame,
  arm: number,
): ICatchObjectInterception {
  const placed: IAutoMovieMotionHumanPlacedAction = context.action(
    context.params.partner,
  );
  const read: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch | undefined =
    placed.motion.launch;
  if (read === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: context.params.partner,
      feasible: {
        kind: "alternatives",
        values: ["the anchor of a throwObject action"],
      },
      reason: `${context.params.partner} is a ${placed.name}, not a throw`,
      fix: "give the throw an anchor and name that anchor in from",
    });
  const launch: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch = read;
  const ahead: number =
    prepareHumanFrameLocal(frame)(launch.point).z -
    CATCH_APPROACH_REACH * arm;
  const closing: number = -prepareHumanFrameLocal({
    origin: { x: 0, y: 0, z: 0 },
    yaw: frame.yaw,
  })(launch.velocity).z;
  const leaving: number = placed.offset + launch.time;
  const released: number = leaving - context.offset;

  // The launch flies the prop's origin; the catch meets the ball's centre,
  // which stands off the origin for a ball not modelled about its centre:
  // that offset as the ball leaves the hand, carried along the path.
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    prepareHumanBall(context, context.params.ball, "ball")(leaving).centre,
    context.prop(context.params.ball).frame(leaving).position,
  );
  const before = prepareCentre(launch, released, offset);
  // A toss of the catcher's own is met as it falls to the chest
  // (`TOSS` of the stature), within the arms wherever it rises.
  if (placed.subject === context.subject) {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const fall: number =
      launch.point.y - CATCH_TOSS_HEIGHT * context.body.measure.stature;
    const vy: number = launch.velocity.y;
    const flight: number = tossFlight(
      context.params.partner,
      vy,
      fall,
    );
    return {
      contact: released + flight,
      speed: { ...launch.velocity, y: vy - g * flight },
      before,
    };
  }
  const flight: number = meetFlight(
    context.params.partner,
    ahead,
    closing,
  );
  return {
    contact: released + flight,
    speed: {
      ...launch.velocity,
      y: launch.velocity.y - AutoMovieEngineGravity.STANDARD * flight,
    },
    before,
  };
}

/**
 * The ball's centre along the launch's path, at seconds of the catch.
 */
function prepareCentre(
  launch: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch,
  released: number,
  offset: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const path = throwObjectLaunchPreparePath(launch);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(path(Math.max(0, t - released)), offset);
}
