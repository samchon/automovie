import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionClockWave } from "../phase-clock/prepareMotionClockWave";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HUMAN_TOUCH_FORM_FORMS } from "./HUMAN_TOUCH_FORM_FORMS";
import { prepareHumanTouchEffectorGoal } from "./prepareHumanTouchEffectorGoal";
import { prepareHumanTouchEffectorPad } from "./prepareHumanTouchEffectorPad";
import { prepareHumanTouchFormTangent } from "./prepareHumanTouchFormTangent";
import { prepareHumanTouchLaidLie } from "./prepareHumanTouchLaidLie";
import { prepareHumanTouchUprightTip } from "./prepareHumanTouchUprightTip";

/**
 * The goal a touch's arm is carried toward at each second: the effector laid on
 * the region, lifted along its normal by `lift sin^2(pi n u)` and moved along
 * its tangent by the clock's windowed wave of `n` cycles between `strokeStart`
 * and `strokeEnd`, and stood off along the normal by the share of the carry
 * still to go. A touch that states a turn (`ITouch.turn`) lays the effector's
 * along axis turned about the normal by the value the arm planner chooses in
 * that range, the goal carrying the range as its family
 * (`IAutoMovieHumanLimbGoal.family`); the travel keeps the tangent. Another
 * arm that works with the same hand (a second hand on a held tool) reads the
 * same goal.
 * Parameter props: The touch.
 * Returns: The goal reader and, for a turn, its selected-goal preparation.
 * The action has admitted the stroke count before either goal is bound.
 */
export function prepareTouchGoal(
  props: IAutoMovieMotionHumanTouch.ITouch,
  rest: IAutoMovieMotionHumanTouchEffector.ILocalResult,
): Pick<IAutoMovieMotionHumanArmCarry.ICarry, "goal" | "prepareChosenGoal"> {
  const { body, clock, side } = props;
  const form: IAutoMovieMotionHumanTouchForm.IForm =
    HUMAN_TOUCH_FORM_FORMS[props.kind];
  const hand: number = body.measure.hand * (props.extent ?? 1);
  const standoff: number =
    (props.standoff ?? 0) +
    prepareHumanTouchEffectorPad(body, side)(props.effector);
  const held: IAutoMovieMotionHumanFrame = {
    origin: props.entry.root,
    yaw: props.entry.yaw,
  };
  const entered: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(held);
  const hint: IAutoMovieVector3 = entered(props.bend);
  const from: IAutoMovieVector3 | undefined =
    props.from === undefined ? undefined : entered(props.from);
  const tangentOf: ReturnType<typeof prepareHumanTouchFormTangent> =
    prepareHumanTouchFormTangent(props.tangent ?? "up", side);
  const effectorGoal: ReturnType<typeof prepareHumanTouchEffectorGoal> =
    prepareHumanTouchEffectorGoal(
      body,
      side,
      props.effector,
      props.lay === "reach",
      rest,
    );
  const lie: ReturnType<typeof prepareHumanTouchLaidLie> =
    prepareHumanTouchLaidLie(body, side, props.lay, props.elbow);
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const oscillation: (t: number) => number =
    prepareMotionClockWave(clock, ["strokeStart", "strokeEnd"], props.count);
  const strokeLinear: (t: number) => number = clock.linear(
    "strokeStart",
    "strokeEnd",
  );
  const turn: IAutoMovieMotionHumanTouch.ITurn | undefined = props.turn;
  const axes = turn === undefined ? [] : [turn.axis];
  const owner: object = {};
  const lifted: number = form.lift * hand;
  const travelled: number = form.travel * hand;
  const still: boolean = form.travel === 0;
  const cycles: number = Math.PI * props.count;
  const kept: IAutoMovieQuaternion | undefined = props.held;
  // A held tool with two fixed material points can roll about their line.
  // Express that roll in the wrist frame so heading changes carry it too.
  const line: IAutoMovieVector3 | undefined =
    turn !== undefined && kept !== undefined && props.limits?.length === 2
      ? AutoMovieCoreVector3.subtract(
          props.limits[1]!.contact,
          props.limits[0]!.contact,
        )
      : undefined;
  const roll: ((degrees: number) => IAutoMovieQuaternion) | undefined =
    line !== undefined && AutoMovieCoreVector3.length(line) > 0
      ? AutoMovieCoreQuaternion.prepareAxisAngle(
          AutoMovieCoreVector3.normalize(line),
        )
      : undefined;
  const contact: IAutoMovieVector3 =
    roll === undefined ? rest.point : props.limits![0]!.contact;
  const hasContact: boolean = AutoMovieCoreVector3.length(contact) >= 1e-9;
  const reference: Pick<IAutoMovieHumanLimbGoal, "reference"> =
    props.reference === undefined ? {} : { reference: props.reference };
  // The vessel as it is held at the lips: the arm is carried toward the
  // arm that holds it there, the one the drinking search admitted, and
  // the vessel's own tip on the way is the hand's attitude's (`TIP`,
  // `AutoMovieMotionHumanDrinkingArm.carried`).
  const lean: number = props.lean ?? 0;
  const preferred = prepareRead(turn?.axis.from ?? 0, true);
  return {
    goal: preferred,
    ...(turn === undefined
      ? {}
      : {
          prepareChosenGoal: (choice: IAutoMovieHumanLimbGoal.IGoalChoice) =>
            choice.owner === owner
              ? prepareRead(choice.values[0]!, false)
              : preferred,
        }),
  };

  function prepareRead(
    degrees: number,
    offersFamily: boolean,
  ): IAutoMovieMotionHumanArmCarry.ICarry["goal"] {
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieHumanLimbGoal => {
      const place: ReturnType<IAutoMovieMotionHumanTouch.ITouch["region"]> =
        props.region(posture, t, projection);
      const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        place.normal,
      );
      const tangent: IAutoMovieVector3 = tangentOf(normal, posture.yaw);
      const u: number = strokeLinear(t);
      const lift: number = lifted * Math.sin(cycles * u) ** 2;
      const travel: number = still ? 0 : travelled * oscillation(t);
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(
          place.point,
          AutoMovieCoreVector3.scale(normal, standoff + lift),
        ),
        AutoMovieCoreVector3.scale(tangent, travel),
      );
      const frame: IAutoMovieMotionHumanFrame = {
        origin: posture.root,
        yaw: posture.yaw,
      };
      const carried: ReturnType<typeof prepareHumanFramePoint> =
        prepareHumanFramePoint(frame);
      // A held rotation turns with the heading and leans with the vessel.
      const rotation: IAutoMovieQuaternion | undefined =
        kept === undefined
          ? undefined
          : AutoMovieCoreQuaternion.normalize(
              AutoMovieCoreQuaternion.multiply(
                prepareHumanTouchUprightTip(normal)(lean),
                AutoMovieCoreQuaternion.multiply(
                  about(posture.yaw - held.yaw),
                  kept,
                ),
              ),
            );
      const others: Pick<IAutoMovieHumanLimbGoal, "clear" | "rests"> | undefined =
        props.others?.(posture, t, projection);
      const approached: IAutoMovieVector3 | undefined =
        from === undefined ? undefined : carried(from);
      const bent: IAutoMovieVector3 = carried(hint);
      const turning: ((degrees: number) => IAutoMovieQuaternion) | undefined =
        turn === undefined || rotation !== undefined
          ? undefined
          : AutoMovieCoreQuaternion.prepareAxisAngle(normal);
      const goal: IAutoMovieHumanLimbGoal = laid(degrees);
      if (turn === undefined || !offersFamily) return goal;
      return {
        ...goal,
        family: {
          key: `touch:${side}`,
          axes,
          owner,
          identity: turn,
          at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
            laid(values[0]!),
        },
      };

      // The goal with the effector's along axis turned about the region's
      // normal by `degrees` from the direction the travel's tangent gives it.
      function laid(degrees: number): IAutoMovieHumanLimbGoal {
        if (rotation !== undefined) {
          const turned: IAutoMovieQuaternion =
            roll === undefined || degrees === 0
              ? rotation
              : AutoMovieCoreQuaternion.normalize(
                  AutoMovieCoreQuaternion.multiply(rotation, roll(degrees)),
                );
          return {
            point: AutoMovieCoreVector3.subtract(
              point,
              AutoMovieCoreQuaternion.rotateVector(turned, contact),
            ),
            rotation: turned,
            bend: bent,
            ...(hasContact ? { contact } : {}),
            ...(props.limits === undefined ? {} : { limits: props.limits }),
            ...reference,
            ...others,
          };
        }
        const along: IAutoMovieVector3 =
          degrees === 0
            ? tangent
            : AutoMovieCoreQuaternion.rotateVector(turning!(degrees), tangent);
        const laid: IAutoMovieHumanLimbGoal = effectorGoal(
          point,
          ...lie(
            posture,
            place.point,
            normal,
            along,
            props.facing,
            approached,
            lean,
          ),
          bent,
        );
        return {
          ...laid,
          ...reference,
          ...others,
        };
      }
    };
  }
}
