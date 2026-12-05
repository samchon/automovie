import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanThrowObjectLever, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { motionHumanHeld } from "../compose/motionHumanHeld";
import { readStrikingHeldTool } from "../striking-held/readStrikingHeldTool";
import type { ILever as IThrowObjectLeverLever } from "./throw-object-lever/ILever";
import { prepareAimed as throwObjectLaunchPrepareAimed } from "../throwing/throw-object-launch/prepareAimed";

/**
 * Read the lever of a throw.
 * Parameter props: The context, the throwing hand, the standing shoulder, the
 * hand's grip at the release, the hand's rotation there, the target, the
 * release angle, the implement and the thrown prop (absent for an empty
 * hand).
 * Returns: The lever, or undefined when no path at that angle reaches the
 * target from the release point.
 * When the implement lacks the named point
 * (`StrikingHeld`).
 */
export function throwObjectLever(
  props: IOfProps,
): IThrowObjectLeverLever | undefined {
  // The point that flies, in the hand's grip frame: the implement's
  // working point, else the thrown prop's origin as the hand holds it,
  // else the grip itself.
  const tip: IAutoMovieVector3 =
    props.implement !== undefined
      ? readStrikingHeldTool(props.context, props.side, props.implement.prop, {
          tip: props.implement.point,
        }).tip
      : props.prop !== undefined &&
          props.context.entry.holds[props.side] === props.prop
        ? motionHumanHeld(props.context, props.side, props.prop).frame.position
        : { x: 0, y: 0, z: 0 };

  // The working point where the hand's grip at the release holds it.
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    props.release,
    AutoMovieEngineQuaternion.rotateVector(props.held, tip),
  );
  const velocity: IAutoMovieVector3 | undefined =
    throwObjectLaunchPrepareAimed(props.degrees)(point, props.target);
  if (velocity === undefined) return undefined;

  // The least turn about the shoulder that carries the velocity's part
  // square to the lever, w = (r x v) / |r|^2; its part along the lever is
  // the velocity every point of the lever shares.
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    props.shoulder,
  );
  const turn: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(lever, velocity),
    1 / AutoMovieEngineVector3.dot(lever, lever),
  );
  const shared: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    velocity,
    AutoMovieEngineVector3.cross(turn, lever),
  );
  const omega: number = AutoMovieEngineVector3.length(turn);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(turn);

  // An unturned hand translates, so it carries the launch velocity itself;
  // an implement's hand moves as the lever does at the grip.
  const hand: IAutoMovieVector3 =
    props.implement === undefined
      ? velocity
      : AutoMovieEngineVector3.add(
          shared,
          AutoMovieEngineVector3.cross(
            turn,
            AutoMovieEngineVector3.subtract(props.release, props.shoulder),
          ),
        );
  return {
    point,
    velocity,
    hand,
    axis,
    omega,
    rotation:
      props.implement === undefined
        ? (): IAutoMovieQuaternion => props.held
        : prepareRotation(axis, omega, props.held),
  };
}

/**
 * The hand's rotation as the lever turns it, at seconds from the release.
 */
function prepareRotation(
  axis: IAutoMovieVector3,
  omega: number,
  held: IAutoMovieQuaternion,
): (t: number) => IAutoMovieQuaternion {
  const turned = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (t: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(
      turned((omega * t * 180) / Math.PI),
      held,
    );
}

/**
 * The record of `IOfProps`'s site.
 */
type IOfProps = {
  context: Pick<IAutoMovieMotionHumanActionContext, OfPropsContext>;
  side: AutoMovieHumanSide;
  shoulder: IAutoMovieVector3;
  release: IAutoMovieVector3;
  held: IAutoMovieQuaternion;
  target: IAutoMovieVector3;
  degrees: number;
  implement?: IAutoMovieMotionHumanThrowObjectLever.IImplement;
  prop?: string;
};

/**
 * The alternatives of `OfPropsContext`'s site.
 */
type OfPropsContext = "body" | "entry" | "prop" | "subject";
