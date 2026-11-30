import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanRope,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { getUp } from "../../floor/internal/getUp";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { HumanHand } from "../../posture/internal/HumanHand";
import { ropeHolds } from "./ropeHolds";
import { ropeLine } from "./ropeLine";

/*
 * Climbs and descents of an upright rope on the hang base: a climb moves one
 * hand up a step at a time and re-sets the foot lock below the lower hand one
 * foot after the other; a descent lets the hands and the lock down the same
 * way from where the hands hold, each move no faster than the speed bound,
 * and lands on the floor one foot at a time. A hand closes round the rope
 * from the body's side; a locked foot presses on the rope from above. The
 * cadence it states, STEP and BEAT, is the level traverse's too
 * (`ropeTraverse`).
 */
export namespace ropeSupport {
  /*
   * One hand's move along the rope, arm lengths. Provisional: a
   * hand-over-hand pull; missing a measured rope-climb reach per pull.
   */
  export const STEP: number = 0.45;

  /*
   * Seconds per hand or foot move on the rope, which the performer's manner
   * varies. Provisional: missing a measured rope-climb cadence.
   */
  export const BEAT: number = 0.6;

  /*
   * Climb or descend an upright rope.
   * Parameter context: The action's context, standing at the rope's foot or
   * hanging on it.
   * Parameter p: The climb or the descent.
   * Returns: The crossing.
   * Refuses (reach, `rise` or `line`) when the rope is too short for the rise
   * or the descent's start, and (reach, `speed`) for a descent bound that is
   * not positive.
   */
  export function upright(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams>,
    p: UprightP,
  ): IAutoMovieMotionHumanActionPlan {
    const measure: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      context.body.measure;
    const line: ropeLine.ILine = ropeLine.read(context, p.rope, p.line);
    const arm: number = measure.upperArm + measure.forearm;
    const step: number = STEP * arm;
    const floor: number = line.floor;
    const start: number = floor + measure.shoulderHeight + 0.5 * arm;
    function entered(link: string): IAutoMovieVector3 {
      return AutoMovieMotionHumanFrame.at(context, {
        target: { type: "link", link },
        seconds: 0,
      }).position;
    }
    const top: number =
      p.kind === "climb"
        ? start + Math.max(0, p.rise)
        : Math.max(entered("leftHand").y, entered("rightHand").y);
    if (top > line.high.y)
      throw ropeLine.refusal(
        p.kind === "climb" ? "rise" : "line",
        p.kind === "climb" ? p.rise : p.line,
        `the rope is ${(top - line.high.y).toFixed(3)} m too short`,
      );

    const forward: IAutoMovieVector3 = HumanFrame.forward(
      context.entry.posture.yaw,
    );
    const lateral: IAutoMovieVector3 = HumanFrame.forward(
      context.entry.posture.yaw + 90,
    );
    const holds: ropeHolds.IOn = ropeHolds.on(context, p.rope, p.line);
    const toBody: IAutoMovieVector3 = ropeHolds.toward(
      line,
      context.entry.posture.root,
    );
    function hand(
      side: AutoMovieHumanSide,
      height: number,
    ): IAutoMovieMotionHumanBase.IHold {
      return {
        effector: { type: "hand", side },
        target: holds.at(ropeLine.atHeight(line, height), toBody),
      };
    }
    function lock(
      side: AutoMovieHumanSide,
      height: number,
    ): IAutoMovieMotionHumanBase.IHold {
      return {
        effector: { type: "foot", side },
        target: holds.at(
          AutoMovieEngineVector3.add(
            ropeLine.atHeight(line, height),
            AutoMovieEngineVector3.scale(
              lateral,
              side === "left" ? SPLIT : -SPLIT,
            ),
          ),
          UP,
        ),
      };
    }
    function locked(right: number, left: number): IAutoMovieMotionHumanBase.IHold[] {
      const height: number = Math.min(right, left) - LOCK * measure.hipHeight;
      return [lock("left", height), lock("right", height)];
    }
    // The floor: where the climb stood, or behind the rope for a descent's
    // landing.
    function ground(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold {
      return {
        effector: { type: "foot", side },
        target: {
          type: "surface",
          under:
            p.kind === "climb"
              ? entered(`${side}Toes`)
              : AutoMovieEngineVector3.add(
                  { ...ropeLine.atHeight(line, floor), y: floor },
                  AutoMovieEngineVector3.add(
                    AutoMovieEngineVector3.scale(forward, -STAND_OFF),
                    AutoMovieEngineVector3.scale(
                      lateral,
                      side === "left" ? STANCE : -STANCE,
                    ),
                  ),
                ),
        },
      };
    }
    function stance(
      at: string,
      held: readonly IAutoMovieMotionHumanBase.IHold[],
      prefer: IAutoMovieMotionHumanLieDown.IPose | undefined,
      seconds: number = BEAT,
      fixed?: boolean,
    ): ropeHolds.IStep {
      return {
        stance: {
          at,
          holds: held,
          ...(prefer === undefined ? {} : { prefer }),
        },
        seconds,
        ...(fixed === true ? { fixed } : {}),
      };
    }

    const steps: ropeHolds.IStep[] = [];
    if (p.kind === "climb") {
      // Grip, lock, then each cycle the lower hand passes the upper by a
      // step and the lock is drawn up below the lower hand.
      let right: number = start;
      let left: number = start - step;
      steps.push(
        stance("floor", [ground("left"), ground("right")], getUp.POSES.stood),
        stance(
          "grip",
          [ground("left"), ground("right"), hand("right", right), hand("left", left)],
          undefined,
        ),
        stance(
          "lock",
          [hand("right", right), hand("left", left), ...locked(right, left)],
          CLIMB,
        ),
      );
      while (Math.min(right, left) < top - step) {
        const held: IAutoMovieMotionHumanBase.IHold[] = locked(right, left);
        if (right <= left) right += 2 * step;
        else left += 2 * step;
        steps.push(
          stance(
            `hand${steps.length}`,
            [hand("right", right), hand("left", left), ...held],
            CLIMB,
          ),
        );
        steps.push(
          stance(
            `lock${steps.length}`,
            [hand("right", right), hand("left", left), ...locked(right, left)],
            CLIMB,
          ),
        );
      }
    } else {
      // A descent from where the entering hands hold the rope: each cycle the
      // upper hand passes the lower by a step downward and the lock is let
      // down below it, each move no faster than the bound, until the feet
      // reach the floor and the hands let go.
      const speed: number = p.speed ?? SPEED;
      if (speed <= 0)
        throw ropeLine.refusal(
          "speed",
          speed,
          "a descent needs a positive speed bound",
        );
      const seconds: number = Math.max(BEAT, (2 * step) / speed);
      let right: number = entered("rightHand").y;
      let left: number = entered("leftHand").y;
      steps.push(
        stance(
          "onRope",
          [hand("right", right), hand("left", left), ...locked(right, left)],
          CLIMB,
        ),
      );
      while (Math.max(right, left) - 2 * step >= start - step) {
        if (right >= left) right -= 2 * step;
        else left -= 2 * step;
        const held: IAutoMovieMotionHumanBase.IHold[] = steps
          .at(-1)!
          .stance.holds.filter(
            (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
              hold.effector.type === "foot",
          );
        steps.push(
          stance(
            `hand${steps.length}`,
            [hand("right", right), hand("left", left), ...held],
            CLIMB,
            seconds,
            true,
          ),
          stance(
            `lock${steps.length + 1}`,
            [hand("right", right), hand("left", left), ...locked(right, left)],
            CLIMB,
            seconds,
            true,
          ),
        );
      }
      // The feet come down to the floor one at a time.
      const lockedRight: IAutoMovieMotionHumanBase.IHold | undefined = steps
        .at(-1)!
        .stance.holds.find(
          (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
            hold.effector.type === "foot" && hold.effector.side === "right",
        );
      steps.push(
        stance(
          "floorLeft",
          [
            ground("left"),
            ...(lockedRight === undefined ? [] : [lockedRight]),
            hand("right", right),
            hand("left", left),
          ],
          undefined,
          seconds,
          true,
        ),
        stance(
          "floor",
          [ground("left"), ground("right"), hand("right", right), hand("left", left)],
          undefined,
          seconds,
          true,
        ),
        stance("release", [ground("left"), ground("right")], getUp.POSES.stood),
      );
    }
    const clock: ropeHolds.IClock = ropeHolds.clock(
      context,
      ropeHolds.oneFootAtATime(steps),
    );
    return {
      ...AutoMovieMotionHumanAuthoring.act(context, {
        phases: clock.phases,
        base: AutoMovieMotionHumanBase.hang(context, clock),
        parts: [],
      }),
      base: { kind: "standing" },
    };
  }
}

/*
 * The climb or the descent `upright` takes.
 */
type UprightP =
  | IAutoMovieMotionHumanRope.IClimb
  | IAutoMovieMotionHumanRope.IDescend;

/*
 * Straight up: the normal a locked foot presses on the rope from.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The locked feet below the lower hand, hip heights. Provisional: the hands
 * overhead and the knees drawn up to the lock, the hips well below the hands;
 * missing a measured J-hook or S-wrap lock height.
 */
const LOCK: number = 1.5;

/*
 * The fastest descent when none is asked, metres per second. Provisional:
 * missing a measured controlled rope-descent speed.
 */
const SPEED: number = 1;

/*
 * How far behind the rope a descent's feet land, metres. Provisional: a
 * forearm's length.
 */
const STAND_OFF: number = 0.3;

/*
 * The landing feet's half spacing, metres. Provisional: missing a measured
 * landing stance.
 */
const STANCE: number = 0.12;

/*
 * The climbing pose: the hands up the rope in front with the elbows bent, the
 * feet drawn up into the lock, degrees. Provisional angles.
 */
const CLIMB: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHand.shape("left", "fist"),
    ...HumanHand.shape("right", "fist"),
    leftUpperLeg: [60, 5, 0],
    rightUpperLeg: [60, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [150, 15, 0],
    rightUpperArm: [150, 15, 0],
    leftLowerArm: [50, 0, 0],
    rightLowerArm: [50, 0, 0],
  },
};

/*
 * A foot's offset from the rope in a lock, metres. Provisional: the rope
 * between the feet.
 */
const SPLIT: number = 0.04;
