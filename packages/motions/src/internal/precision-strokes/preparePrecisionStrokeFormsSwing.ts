import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareStrikingHeldHand } from "../striking-held/prepareStrikingHeldHand";
import { prepareHoldPrecisionSwing } from "./prepareHoldPrecisionSwing";
import type { IPrecisionStrokeFormsSwing } from "./IPrecisionStrokeFormsSwing";
import { precisionStrokeFormsAxis } from "./precisionStrokeFormsAxis";
import { precisionStrokeFormsReach } from "./precisionStrokeFormsReach";

/*
 * A stroke's striking hand frame by its swing's progress: the backswing from
 * 0 to the contact at 1 and the follow-through on to 2, along the shot for a
 * linear row (its draw, in forearm lengths) and about the working point's
 * pivot for a swinging one (its sweep). A swinging row's backswing and
 * follow-through keep the whole arm in front of the trunk and within reach:
 * the swing goes back and on only while the arm's line from its shoulder to
 * the hand stays ahead of the trunk's front (the shoulder lies on the root's
 * frontal plane, so the line's middle is half the chest's depth ahead when
 * the hand is a whole depth ahead) and the hand within the arm's reach of the
 * striking shoulder as it stood, and holds where the arm would pass into the
 * trunk or out of reach (`holdPrecisionSwing`). A linear row's short draw is
 * laid as it is.
 * Parameter props: The swing's body, row, hand, implement, contact, shot and
 * stance.
 * Returns: The hand frame by progress, world metres.
 */
export function preparePrecisionStrokeFormsSwing(
  props: IPrecisionStrokeFormsSwing,
): (ratio: number) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const { body, form, side, tool, contact, direction } = props;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const cue: boolean = form.point === "tip";
  const working: IAutoMovieVector3 = precisionStrokeFormsAxis(form, side, direction);
  const facing: IAutoMovieVector3 = cue ? up : direction;
  const forearm: number = body.measure.forearm;
  const radius: number = tool.length + forearm * 0.25;
  if (form.sweep === 0) {
    const place: ReturnType<typeof prepareStrikingHeldHand> =
      prepareStrikingHeldHand(tool, 0, working, facing);
    return (ratio: number): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
      place(
        AutoMovieEngineVector3.add(
          contact,
          AutoMovieEngineVector3.scale(
            direction,
            (ratio - 1) * form.draw * forearm,
          ),
        ),
      );
  }
  const arc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    working,
    direction,
  );
  const turn: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(arc);
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    contact,
    AutoMovieEngineVector3.scale(working, radius),
  );
  const path = (ratio: number): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const rotation: IAutoMovieQuaternion = turn((ratio - 1) * form.sweep);
    return prepareStrikingHeldHand(
      tool,
      0,
      AutoMovieEngineQuaternion.rotateVector(rotation, working),
      AutoMovieEngineQuaternion.rotateVector(rotation, direction),
    )(
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(rotation, working),
          radius,
        ),
      ),
    );
  };
  const forward: IAutoMovieVector3 = humanFrameForward(props.entry.yaw);
  const arm: number = precisionStrokeFormsReach(body);
  return prepareHoldPrecisionSwing(path, (ratio: number): number => {
    const point: IAutoMovieVector3 = path(ratio).point;
    return Math.min(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(point, props.entry.root),
        forward,
      ) - body.measure.chestDepth,
      arm -
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(point, props.shoulder),
        ),
    );
  });
}
