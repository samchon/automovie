import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { FitClearArmPoseVerdict } from "../../compose/internal/FitClearArmPoseVerdict";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { prepareFitClearArmPose } from "../../compose/internal/prepareFitClearArmPose";
import { prepareHumanTrunkPoseFooting } from "../../compose/internal/prepareHumanTrunkPoseFooting";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { StrikingBlade } from "../../striking/internal/StrikingBlade";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingHeldGoal } from "../../striking/internal/StrikingHeldGoal";
import { StrikingSupport } from "../../striking/internal/StrikingSupport";
import { PrecisionStrokeFormsAddress } from "./PrecisionStrokeFormsAddress";
import { PrecisionStrokeFormsFeed } from "./PrecisionStrokeFormsFeed";
import { precisionStrokeTool } from "./precisionStrokeTool";
import { prepareAddressPrecisionStroke } from "./prepareAddressPrecisionStroke";
import { prepareHoldPrecisionSwing } from "./prepareHoldPrecisionSwing";
import { trajectoryPrecisionStroke } from "./trajectoryPrecisionStroke";

/*
 * The precision stroke families: each row's fixed geometry, registered as the
 * row is made (`createPrecisionSportStroke`), and the address each one is
 * played from.
 *
 * The address is where the striker stands for a stroke to meet its ball: the
 * grip lies where the implement, as the hand holds it, puts its working point
 * on the contact with its face toward the shot (the bare hand's palm on the
 * contact itself), and the striking shoulder (both shoulders' middle for a
 * two-handed grip) lies within the arm's reach of the grip, on the line the
 * implement continues, so the arm and the implement meet the ball as one lever,
 * the arm-and-club model of the swing (Cochran and Stobbs 1968, The Search for
 * the Perfect Swing). From there the stance moves to the nearest place where
 * the arm planner finds the stroke's contact pose clear of the body
 * (`fitClearArmPose`). The family's stance is the facing the caller stands the
 * striker at. A take or a staging places its striker there; a scene that needs
 * an approach walks to it first. The stroke itself never steps.
 */
export namespace PrecisionStrokeForms {
  /*
   * Fixed geometry and provisional neutral timing for one stroke. Angles are
   * degrees, timing is seconds, and a linear draw is in forearm lengths.
   */
  export interface IForm {
    /*
     * Implement's active working affordance.
     */
    point: string;

    /*
     * Working shaft direction at impact, down from horizontal. A cue points
     * along the shot.
     */
    down: number;

    /*
     * Angular travel to and through the strike for the swinging rows.
     */
    sweep: number;

    /*
     * Backward and forward travel for short linear rows.
     */
    draw: number;

    /*
     * Trunk turn toward the shot during the swing.
     */
    turn: number;

    /*
     * The outgoing ball's inclination above horizontal.
     */
    loft: number;

    /*
     * Neutral time between action start and strike.
     */
    impact: number;

    /*
     * The backswing's time over the forward swing's (`clock`); `TEMPO` when
     * absent.
     */
    tempo?: number;

    /*
     * A stroke that uses the racket hand without fixing the free hand to its
     * handle.
     */
    oneHand?: true;

    /*
     * A backhand: the ball is met on the side away from the striking hand,
     * the other shoulder leading, so the implement's reach and the trunk's
     * turn are the forehand's mirrored (`handed`).
     */
    backhand?: true;

    /*
     * A checked swing: the share of the swing's path the stroke is arrested
     * at, in (0, 1). The implement never reaches the ball, so the stroke
     * measures no contact and launches nothing.
     */
    check?: number;

    /*
     * A stroke whose striking surface is the bare hand: no implement is held.
     */
    bare?: true;
  }

  /*
   * What an address is read from.
   */
  export interface IAddress {
    /*
     * The striker's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The row played.
     */
    row: string;

    /*
     * The striking hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The striker's facing, degrees about +Y; the family's stance the caller
     * chooses.
     */
    yaw: number;

    /*
     * The ball's centre at impact, world metres.
     */
    ball: IAutoMovieVector3;

    /*
     * The ball's radius, metres.
     */
    radius: number;

    /*
     * Where the shot goes, world metres.
     */
    toward: IAutoMovieVector3;

    /*
     * The implement in the striking hand's grip frame, as the hand will hold it
     * (`motionHumanHeld.grasped`); none for a bare hand.
     */
    held?: IAutoMovieMotionHumanHeld.IHeld;
  }

  /*
   * What a feed is read from: the address's inputs with the stance given
   * instead of the ball.
   */
  export interface IFeed extends Omit<IAddress, "ball"> {
    /*
     * The striker's stance, the floor point under its root, world metres.
     */
    at: IAutoMovieVector3;

    /*
     * The ball's centre height at impact, world metres: where its flight
     * brings it as the stroke meets it (a forehand's waist height, a tee's
     * ball on the ground).
     */
    height: number;
  }

  /*
   * The share of the arm's reach the grip lies within at impact: the chord of
   * an arm whose elbow is flexed about 36 degrees, cos 18 degrees for upper arm
   * and forearm of near-equal length, since a striking arm meets the ball with
   * its elbow slightly bent rather than locked; the same reach the stroke
   * address hinges to (`addressPrecisionStroke`). Provisional: no single
   * measured elbow angle at impact holds across these strokes.
   */
  export const ARM: number = 0.95;

  /*
   * The rounds the address places the stance, reads the stroke's pose at
   * contact and places the stance again: the hinge follows the grip's place
   * from the body, which moves little after the first round (provisional).
   */
  export const ADDRESSED: number = 4;

  /*
   * The stance steps the address tries on either side of the arm-and-club
   * place, nearest first and further back before nearer, before it bisects:
   * four steps of a quarter of the arm's reach (`SCAN_STEP`) cover a whole
   * reach each way (provisional).
   */
  export const SCAN: number = 4;

  /*
   * The scan's step, a share of the arm's reach (`reach`); provisional.
   */
  export const SCAN_STEP: number = 1 / 4;

  /*
   * The bisections between a refused and a clear stance: three cut the step to
   * an eighth, under 25 mm for an adult's reach (provisional).
   */
  export const BISECT: number = 3;

  /*
   * A stroke's handedness sign: +1 for the right hand's forehand, -1 for the
   * left's, each turned over for a backhand, whose other shoulder leads and
   * whose implement reaches and trunk turns the mirrored way.
   * Parameter form: The row's form.
   * Parameter side: The striking hand.
   * Returns: +1 or -1.
   */
  export function handed(form: IForm, side: AutoMovieHumanSide): number {
    return (side === "right" ? 1 : -1) * (form.backhand === true ? -1 : 1);
  }

  /*
   * The working direction of a row's implement at impact, from the grip to the
   * working point: along the shot for a cue; else down from the horizontal by
   * the row's angle, across the shot to the striking side for a two-handed grip
   * and to the other side for a one-handed one, both mirrored for a backhand.
   * Parameter form: The row's form.
   * Parameter side: The striking hand.
   * Parameter direction: The shot's horizontal direction, unit.
   * Returns: The unit working direction.
   */
  export function axis(
    form: IForm,
    side: AutoMovieHumanSide,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    if (form.point === "tip") return direction;
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      up,
      direction,
    );
    const down: number = (form.down * Math.PI) / 180;
    const sign: number = handed(form, side);
    const reach: number = form.oneHand === true ? -sign : sign;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(across, reach * Math.cos(down)),
      AutoMovieEngineVector3.scale(up, -Math.sin(down)),
    );
  }

  /*
   * What a stroke's swing is laid from.
   */
  export interface ISwing {
    /*
     * The striker's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The row's form.
     */
    form: IForm;

    /*
     * The striking hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The implement as the striking hand holds it, or the bare hand.
     */
    tool: IAutoMovieMotionHumanStrikingHeld.ITool;

    /*
     * Where the working point meets the ball, world metres.
     */
    contact: IAutoMovieVector3;

    /*
     * The shot's horizontal direction, unit.
     */
    direction: IAutoMovieVector3;

    /*
     * The stance the stroke enters from: its root and its facing.
     */
    entry: IAutoMovieMotionHumanPosture;

    /*
     * The striking shoulder at that stance, world metres.
     */
    shoulder: IAutoMovieVector3;
  }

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
  export function prepareSwing(
    props: ISwing,
  ): (ratio: number) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const { body, form, side, tool, contact, direction } = props;
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const cue: boolean = form.point === "tip";
    const working: IAutoMovieVector3 = axis(form, side, direction);
    const facing: IAutoMovieVector3 = cue ? up : direction;
    const forearm: number = body.measure.forearm;
    const radius: number = tool.length + forearm * 0.25;
    if (form.sweep === 0) {
      const place: ReturnType<typeof StrikingHeld.prepareHand> =
        StrikingHeld.prepareHand(tool, 0, working, facing);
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
      return StrikingHeld.prepareHand(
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
    const arm: number = reach(body);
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

  /*
   * PrecisionStrokeFormsAddress, read through this namespace.
   */
  export const address: typeof PrecisionStrokeFormsAddress =
    PrecisionStrokeFormsAddress;

  /*
   * PrecisionStrokeFormsFeed, read through this namespace: the ball's centre
   * at impact that a striker standing at a stance plays, the address read the
   * other way, so a scene aims a feed or a toss at the stroke.
   */
  export const feed: typeof PrecisionStrokeFormsFeed = PrecisionStrokeFormsFeed;

  /*
   * The planner's verdict on a stroke's contact pose from one stance: the quiet
   * stance there, turned toward the shot by the row's turn and hinged to the
   * grip as the stroke turns and hinges it at the contact, with the striking
   * hand holding the tool on its swing's contact frame (`swing`) and a second
   * hand on the handle where one grips it.
   * Parameter props: The address asked.
   * Parameter form: The row's form.
   * Parameter stroke: The stroke's tool.
   * Parameter contacted: Where the working point meets the ball, world metres.
   * Parameter direction: The shot's horizontal direction, unit.
   * Parameter at: The stance's floor point, world metres.
   * Returns: The planner's verdict (`fitClearArmPose`).
   */
  export function prepareContact(
    props: IAddress,
    form: IForm,
    stroke: precisionStrokeTool.IStrokeTool,
    contacted: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): (at: IAutoMovieVector3) => FitClearArmPoseVerdict {
    const sign: number = handed(form, props.side);
    const other: AutoMovieHumanSide = props.side === "right" ? "left" : "right";
    const upperArm: number =
      props.side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm;
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(props.body);
    const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
      props.body,
    );
    const strike: ReturnType<typeof StrikingHeldGoal.prepare> =
      StrikingHeldGoal.prepare(props, stroke.tool, 0);
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(props.body, props.side);
    const supportGoal: ReturnType<typeof StrikingSupport.prepareGoal> | undefined =
      stroke.support === null
        ? undefined
        : StrikingSupport.prepareGoal(props.body, stroke.tool);
    const standAt: ReturnType<typeof prepareStandPosture> = prepareStandPosture(
      props.body,
    );
    const footing: ReturnType<typeof prepareHumanTrunkPoseFooting> =
      prepareHumanTrunkPoseFooting(props.body);
    const turned: ReturnType<typeof StrikingBlade.prepareTurned> =
      StrikingBlade.prepareTurned(sign * form.turn);
    const fitClear: ReturnType<typeof prepareFitClearArmPose> =
      prepareFitClearArmPose({
        body: props.body,
        side: props.side,
        ...(stroke.support === null
          ? {}
          : { second: other, grasp: trajectoryPrecisionStroke.GRASP }),
      });
    return (at: IAutoMovieVector3): FitClearArmPoseVerdict => {
      const stance: IAutoMovieMotionHumanPosture = standAt(at, props.yaw);
      // The swing as the stroke lays it from this stance (`prepareSwing`), its
      // grip judged at the contact with the row's turn.
      const path: (
        ratio: number,
      ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame = prepareSwing({
        body: props.body,
        form,
        side: props.side,
        tool: stroke.tool,
        contact: contacted,
        direction,
        entry: stance,
        shoulder: read(resolve(stance).pose)[upperArm]!.worldPosition,
      });
      const hinge: ReturnType<typeof prepareAddressPrecisionStroke> =
        prepareAddressPrecisionStroke(
          props.body,
          stance,
          footing(stance),
          props.side,
          path(1).point,
          undefined,
          0,
          Infinity,
        );
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = path(1);
      const posture: IAutoMovieMotionHumanPosture = hinge(turned(stance), 1);
      const striking: IAutoMovieHumanLimbGoal = strike(frame, hang(posture));
      const supporting: IAutoMovieHumanLimbGoal | undefined =
        supportGoal === undefined || stroke.support === null
          ? undefined
          : supportGoal(posture, frame, stroke.support);
      return fitClear({
        posture: {
          ...posture,
          limbs: {
            ...posture.limbs,
            ...(props.side === "left"
              ? { leftArm: striking }
              : { rightArm: striking }),
            ...(supporting === undefined
              ? {}
              : other === "left"
                ? { leftArm: supporting }
                : { rightArm: supporting }),
          },
        },
      });
    };
  }

  /*
   * A precision stroke's phrase on its clock: the preparation (the backswing),
   * the attack to the contact (the forward swing), the follow-through and the
   * return. The preparation and the attack split the time from the stroke's
   * start to its contact by the row's tempo, the backswing's time over the
   * forward swing's; the follow-through and the return are shares of that time
   * (provisional).
   * Parameter impact: Seconds from the stroke's start to its contact; positive.
   * Parameter tempo: The backswing's time over the forward swing's; `TEMPO`
   * when absent.
   * Returns: The clock, whose `stroke` is the contact.
   */
  export function clock(
    impact: number,
    tempo: number = TEMPO,
  ): IAutoMovieMotionClock {
    return motionClockPhrase({
      prepare: (tempo / (1 + tempo)) * impact,
      attack: impact / (1 + tempo),
      follow: 0.36 * impact,
      retract: 0.5 * impact,
    });
  }

  /*
   * The tempo of a row that states none: a backswing 0.64 and a forward swing
   * 0.36 of the time to contact (provisional).
   */
  export const TEMPO: number = 0.64 / 0.36;

  /*
   * The arm's reach from the shoulder to the grip in the palm, metres: the
   * upper arm, the forearm and half the hand.
   * Parameter body: The body.
   * Returns: Metres.
   */
  export function reach(body: IAutoMovieMotionHumanBody): number {
    return body.measure.upperArm + body.measure.forearm + body.measure.hand / 2;
  }
}
