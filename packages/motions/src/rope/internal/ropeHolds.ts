import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { ropeLine } from "./ropeLine";

/*
 * The holds and the clock a rope crossing hangs on (`ropeSupport`,
 * `prepareBaseRopeTraverse`): a hold is a frame offset from the rope's line, turned so
 * its outward normal faces where the contact presses from, and a crossing's
 * stances are reached one after another on a sequence of named phases.
 */
export namespace ropeHolds {
  /*
   * The frame offsets of one rope line.
   */
  export interface IOn {
    /*
     * A hold on the line at a point, its normal (world, unit) the direction
     * the contact presses from.
     */
    at(point: IAutoMovieVector3, normal: IAutoMovieVector3): IAutoMovieMotionHumanBase.IHoldTarget;
  }

  /*
   * Prepare the holds of a rope's line.
   * Parameter context: The crossing's context.
   * Parameter rope: The rope prop.
   * Parameter id: Its line affordance.
   * Returns: The hold builder.
   */
  export function on(
    context: IAutoMovieMotionHumanActionContext,
    rope: string,
    id: string,
  ): IOn {
    const site: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: rope,
      site: id,
    };
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: site },
    )(0);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    const turnUp: ReturnType<typeof prepareTurnUp> = prepareTurnUp();
    return {
      at: (
        point: IAutoMovieVector3,
        normal: IAutoMovieVector3,
      ): IAutoMovieMotionHumanBase.IHoldTarget => ({
        type: "offset",
        of: site,
        axes: "world",
        transform: {
          position: AutoMovieEngineVector3.subtract(point, frame.position),
          rotation: turnUp(
            AutoMovieEngineQuaternion.rotateVector(inverse, normal),
          ),
        },
      }),
    };
  }

  /*
   * The unit direction from a rope's line to a point, square to the line:
   * where a hand closes round the rope from; straight up when the point lies
   * on the line.
   */
  export function prepareToward(
    line: ropeLine.ILine,
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    return (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        line.low,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        d,
        AutoMovieEngineVector3.scale(
          line.axis,
          AutoMovieEngineVector3.dot(d, line.axis),
        ),
      );
      return AutoMovieEngineVector3.length(across) > 1e-6
        ? AutoMovieEngineVector3.normalize(across)
        : UP;
    };
  }

  /*
   * One stance of a crossing and the duration of the move into it, seconds.
   */
  export interface IStep {
    stance: IAutoMovieMotionHumanBase.IHangStance<string>;
    duration: number;
    /*
     * Whether the move keeps its duration under the manner (a speed bound).
     */
    fixed?: boolean;
  }

  /*
   * Lay the crossing's stances on one clock: the move into each stance takes
   * its seconds, its name is the instant it is reached, and the last is
   * reached at the end (its name kept as an alias).
   * Parameter context: The crossing's context.
   * Parameter steps: The stances in order, each named by its `at`.
   * Parameter manner: The performer's manner, which varies each move.
   * Returns: The phases and the stances, the last at `end`.
   */
  export function clock(
    context: IAutoMovieMotionHumanActionContext,
    steps: readonly IStep[],
    manner: IAutoMovieMotionManner | undefined,
  ): IClock {
    const names: string[] = steps.map(
      (step: IStep): string => step.stance.time,
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: steps.map(
          (step: IStep, i: number): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name: i === 0 ? OPEN : names[i - 1]!,
            length: step.duration,
            ...(i === 0 ? { event: false } : {}),
            ...(step.fixed === true ? { fixed: true } : {}),
          }),
        ),
        names: { end: names.at(-1)! },
        ...(manner === undefined ? {} : { manner }),
      });
    return {
      phases,
      stances: steps.map(
        (step: IStep, i: number): IAutoMovieMotionHumanBase.IHangStance<string> =>
          i === steps.length - 1 ? { ...step.stance, time: "end" } : step.stance,
      ),
    };
  }

  /*
   * A crossing's phases and stances.
   */
  export interface IClock {
    phases: IAutoMovieMotionHumanPhases<string>;
    stances: IAutoMovieMotionHumanBase.IHangStance<string>[];
  }

  /*
   * Insert, wherever both feet change between two stances, a stance in which
   * only the left foot has moved: a climber re-sets one foot of the lock after
   * the other, so two hands and a foot always bear between moves.
   * Parameter steps: The stances in order.
   * Returns: The stances with the intermediate ones, named `<name>Left`.
   */
  export function oneFootAtATime(steps: readonly IStep[]): IStep[] {
    // Each stance's feet and the places they bear on, found once.
    const lefts: (IAutoMovieMotionHumanBase.IHold | undefined)[] = steps.map(
      (step: IStep): IAutoMovieMotionHumanBase.IHold | undefined =>
        foot(step, "left"),
    );
    const rights: (IAutoMovieMotionHumanBase.IHold | undefined)[] = steps.map(
      (step: IStep): IAutoMovieMotionHumanBase.IHold | undefined =>
        foot(step, "right"),
    );
    const leftPlaces: (string | undefined)[] = lefts.map(
      (hold: IAutoMovieMotionHumanBase.IHold | undefined): string | undefined =>
        JSON.stringify(hold?.target),
    );
    const rightPlaces: (string | undefined)[] = rights.map(
      (hold: IAutoMovieMotionHumanBase.IHold | undefined): string | undefined =>
        JSON.stringify(hold?.target),
    );
    const out: IStep[] = [];
    steps.forEach((step: IStep, i: number): void => {
      const before: IStep | undefined = steps[i - 1];
      const right: IAutoMovieMotionHumanBase.IHold | undefined = rights[i - 1];
      if (
        before !== undefined &&
        right !== undefined &&
        lefts[i] !== undefined &&
        leftPlaces[i - 1] !== leftPlaces[i] &&
        rightPlaces[i - 1] !== rightPlaces[i]
      )
        out.push({
          ...step,
          stance: {
            ...step.stance,
            time: `${step.stance.time}Left`,
            holds: [
              ...step.stance.holds.filter(
                (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
                  !(hold.effector.type === "foot" && hold.effector.side === "right"),
              ),
              right,
            ],
          },
        });
      out.push(step);
    });
    return out;
  }
}

/*
 * A stance's hold of one foot.
 */
function foot(
  step: ropeHolds.IStep,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.IHold | undefined {
  return step.stance.holds.find(
    (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
      hold.effector.type === "foot" && hold.effector.side === side,
  );
}

/*
 * Prepare the shortest turn that takes +Y onto a unit direction: its axis is
 * the direction's own, and the half turn of a direction straight down is about
 * +X.
 */
function prepareTurnUp(): (to: IAutoMovieVector3) => IAutoMovieQuaternion {
  const flip: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (to: IAutoMovieVector3): IAutoMovieQuaternion => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(UP, to);
    const sine: number = AutoMovieEngineVector3.length(axis);
    const degrees: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(UP, to)) * 180) / Math.PI;
    return sine > 1e-9
      ? AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees)
      : degrees > 90
        ? flip(180)
        : AutoMovieEngineQuaternion.identity();
  };
}

/*
 * Straight up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The first phase's name: the move into the first stance, which is no event.
 */
const OPEN: string = "reach";
