import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRope,
  IAutoMovieMotionHumanRopeClimb,
  IAutoMovieMotionHumanRopeDescend,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareBaseRopeStations } from "../../internal/jump-rope/prepareBaseRopeStations";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import { prepareRopeFastSlide } from "./prepareRopeFastSlide";
import { prepareRopeRappel } from "./prepareRopeRappel";
import { ropeHolds } from "./ropeHolds";
import { ropeLine } from "./ropeLine";

/*
 * Climbs and descents of an upright rope on the hang base: a climb moves one
 * hand up a step at a time and re-sets the foot lock below the lower hand one
 * foot after the other; a descent lets the hands and the lock down the same
 * way from where the hands hold, each move no faster than the speed bound,
 * and lands on the floor one foot at a time. A hand closes round the rope
 * from the body's side; a locked foot presses on the rope from above. A hand
 * moves `rope.step` arm lengths in `rope.beat` seconds, which the performer's
 * manner varies; the lock holds `rope.lock` hip heights below the lower hand,
 * each foot `rope.split` off the rope; a descent moves no faster than
 * `rope.descent` and lands `rope.standOff` behind the rope, the feet
 * `rope.stance` apart each side (defaults keys).
 */
export namespace ropeSupport {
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
  ): IAutoMovieMotionHumanPrepared {
    if (p.kind === "descend" && p.style !== undefined)
      return p.style === "rappel"
        ? prepareRopeRappel(context, p)
        : prepareRopeFastSlide(context, p);
    const measure: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      context.body.measure;
    // The defaults the plan reads, each with the use it reports, in the order
    // they are read.
    function numbered(
      key: IAutoMovieMotionHumanDefault.Key,
    ): IAutoMovieMotionHumanDefault.INumbered {
      return AutoMovieMotionHumanDefaults.number(context, { key });
    }
    const beatRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.beat");
    const depthRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.lock");
    const splitRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.split");
    const standOffRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.standOff");
    const spreadRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.stance");
    const beat: number = beatRead.value;
    const depth: number = depthRead.value;
    const split: number = splitRead.value;
    const standOff: number = standOffRead.value;
    const spread: number = spreadRead.value;
    const line: ropeLine.ILine = ropeLine.read(context, p.rope, p.line);
    const arm: number = measure.upperArm + measure.forearm;
    const stepRead: IAutoMovieMotionHumanDefault.INumbered =
      numbered("rope.step");
    const step: number = stepRead.value * arm;
    // The default descent bound, read where a descent without a stated bound
    // takes it.
    const descentRead: IAutoMovieMotionHumanDefault.INumbered | undefined =
      p.kind === "descend" && p.speed === undefined
        ? numbered("rope.descent")
        : undefined;
    const floor: number = line.floor;
    const start: number = floor + measure.shoulderHeight + 0.5 * arm;
    function entered(link: string): IAutoMovieVector3 {
      return AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "link", link },
      })(0).position;
    }
    // A descent starts from where the entering hands hold the rope.
    const hands: Record<AutoMovieHumanSide, IAutoMovieVector3> | undefined =
      p.kind === "descend"
        ? { left: entered("leftHand"), right: entered("rightHand") }
        : undefined;
    const rise: number = p.kind === "climb" ? Math.max(0, p.rise) : 0;
    const top: number =
      p.kind === "climb"
        ? start + rise
        : Math.max(hands!.left.y, hands!.right.y);
    if (top > line.high.y)
      throw ropeLine.refusal(
        p.kind === "climb" ? "rise" : "line",
        p.kind === "climb" ? p.rise : p.line,
        `the rope is ${(top - line.high.y).toFixed(3)} m too short`,
      );

    const forward: IAutoMovieVector3 = humanFrameForward(
      context.entry.posture.yaw,
    );
    const lateral: IAutoMovieVector3 = humanFrameForward(
      context.entry.posture.yaw + 90,
    );
    const holds: ropeHolds.IOn = ropeHolds.on(context, p.rope, p.line);
    const atHeight: ReturnType<typeof ropeLine.prepareAtHeight> =
      ropeLine.prepareAtHeight(line);
    const toward: ReturnType<typeof ropeHolds.prepareToward> =
      ropeHolds.prepareToward(line);
    const toBody: IAutoMovieVector3 = toward(context.entry.posture.root);
    function hand(
      side: AutoMovieHumanSide,
      height: number,
    ): IAutoMovieMotionHumanBase.IHold {
      return {
        effector: { type: "hand", side },
        target: holds.at(atHeight(height), toBody),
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
            atHeight(height),
            AutoMovieEngineVector3.scale(
              lateral,
              side === "left" ? split : -split,
            ),
          ),
          UP,
        ),
      };
    }
    function locked(lower: number): IAutoMovieMotionHumanBase.IHold[] {
      const height: number = lower - depth * measure.hipHeight;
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
            toes !== undefined
              ? toes[side]
              : AutoMovieEngineVector3.add(
                  { ...atHeight(floor), y: floor },
                  AutoMovieEngineVector3.add(
                    AutoMovieEngineVector3.scale(forward, -standOff),
                    AutoMovieEngineVector3.scale(
                      lateral,
                      side === "left" ? spread : -spread,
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
      duration: number = beat,
      fixed?: boolean,
    ): ropeHolds.IStep {
      return {
        stance: {
          time: at,
          holds: held,
          ...(prefer === undefined ? {} : { prefer }),
        },
        duration,
        ...(fixed === true ? { fixed } : {}),
      };
    }

    // A climb stands on the floor where it stood: its feet's places at entry.
    const toes: Record<AutoMovieHumanSide, IAutoMovieVector3> | undefined =
      p.kind === "climb"
        ? { left: entered("leftToes"), right: entered("rightToes") }
        : undefined;
    const steps: ropeHolds.IStep[] = [];
    if (p.kind === "climb") {
      // Grip and lock, then draw up the lock whenever the lower hand rises.
      const stations: ReturnType<typeof prepareBaseRopeStations> =
        prepareBaseRopeStations(start, step, rise);
      const heights: Record<AutoMovieHumanSide, number> = {
        right: start,
        left: start - step,
      };
      const grips: Record<AutoMovieHumanSide, IAutoMovieMotionHumanBase.IHold> = {
        right: hand("right", heights.right),
        left: hand("left", heights.left),
      };
      let lower: number = heights.left;
      let feet: IAutoMovieMotionHumanBase.IHold[] = locked(lower);
      steps.push(
        stance("floor", [ground("left"), ground("right")], UPRIGHT),
        stance(
          "grip",
          [ground("left"), ground("right"), grips.right, grips.left],
          undefined,
        ),
        stance("lock", [grips.right, grips.left, ...feet], CLIMB),
      );
      for (const { side, height } of stations) {
        heights[side] = height;
        grips[side] = hand(side, height);
        steps.push(
          stance(
            `hand${steps.length}`,
            [grips.right, grips.left, ...feet],
            CLIMB,
          ),
        );
        const next: number = Math.min(heights.right, heights.left);
        if (next !== lower) {
          lower = next;
          feet = locked(lower);
          steps.push(
            stance(
              `lock${steps.length}`,
              [grips.right, grips.left, ...feet],
              CLIMB,
            ),
          );
        }
      }
    } else {
      // A descent from where the entering hands hold the rope: each cycle the
      // upper hand passes the lower by a step downward and the lock is let
      // down below it, each move no faster than the bound, until the feet
      // reach the floor and the hands let go.
      const speed: number = p.speed ?? descentRead!.value;
      if (speed <= 0)
        throw ropeLine.refusal(
          "speed",
          speed,
          "a descent needs a positive speed bound",
        );
      const duration: number = Math.max(beat, (2 * step) / speed);
      let right: number = hands!.right.y;
      let left: number = hands!.left.y;
      // The feet's holds of the last stance, the left then the right.
      let feet: IAutoMovieMotionHumanBase.IHold[] = locked(
        Math.min(right, left),
      );
      steps.push(
        stance(
          "onRope",
          [hand("right", right), hand("left", left), ...feet],
          CLIMB,
        ),
      );
      while (Math.max(right, left) - 2 * step >= start - step) {
        if (right >= left) right -= 2 * step;
        else left -= 2 * step;
        const held: IAutoMovieMotionHumanBase.IHold[] = feet;
        feet = locked(Math.min(right, left));
        steps.push(
          stance(
            `hand${steps.length}`,
            [hand("right", right), hand("left", left), ...held],
            CLIMB,
            duration,
            true,
          ),
          stance(
            `lock${steps.length + 1}`,
            [hand("right", right), hand("left", left), ...feet],
            CLIMB,
            duration,
            true,
          ),
        );
      }
      // The feet come down to the floor one at a time.
      const lockedRight: IAutoMovieMotionHumanBase.IHold = feet[1]!;
      steps.push(
        stance(
          "floorLeft",
          [
            ground("left"),
            lockedRight,
            hand("right", right),
            hand("left", left),
          ],
          undefined,
          duration,
          true,
        ),
        stance(
          "floor",
          [
            ground("left"),
            ground("right"),
            hand("right", right),
            hand("left", left),
          ],
          undefined,
          duration,
          true,
        ),
        stance("release", [ground("left"), ground("right")], UPRIGHT),
      );
    }
    const clock: ropeHolds.IClock = ropeHolds.clock(
      context,
      ropeHolds.oneFootAtATime(steps),
      p.manner,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      yields: [],
      phases: clock.phases,
      base: {
        ...AutoMovieMotionHumanBase.hang(context, clock),
        ends: p.kind === "climb" ? { kind: "hanging" } : { kind: "standing" },
      },
      parts: [
        prepareHumanPart({
          defaults: [
            beatRead.use,
            depthRead.use,
            splitRead.use,
            standOffRead.use,
            spreadRead.use,
            stepRead.use,
            ...(descentRead === undefined ? [] : [descentRead.use]),
          ],
        }),
      ],
    });
  }
}

/*
 * The climb or the descent `upright` takes.
 */
type UprightP =
  | IAutoMovieMotionHumanRopeClimb
  | IAutoMovieMotionHumanRopeDescend;

/*
 * Straight up: the normal a locked foot presses on the rope from.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Standing upright on the floor: level, with no joint the solve keeps near.
 */
const UPRIGHT: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {},
};

/*
 * The climbing pose: the hands up the rope in front with the elbows bent, the
 * feet drawn up into the lock, degrees. Provisional angles.
 */
const CLIMB: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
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
