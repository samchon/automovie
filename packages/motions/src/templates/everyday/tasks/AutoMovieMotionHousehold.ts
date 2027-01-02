import type {
  AutoMovieBodySide,
  IAutoMovieCoordinateReference,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { labelled } from "../../../internal/statement/labelled";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { phaseBody } from "../../../internal/templates/phaseBody";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

const { act, at } = labelled("Household");

/**
 * Pure-animator daily work and household activity templates composed from
 * {@link AutoMovieMotionPosture.groove}, {@link AutoMovieMotionPosture.phase},
 * {@link AutoMovieMotionPosture.play}, and {@link AutoMovieMotionContact}.
 *
 * Covers surface wiping, vessel stirring, rolling dough, board chopping, yard raking/sweeping,
 * lever hand-pumping, drawer opening/reaching/closing, across-table handovers, and high-stool
 * mounting or dismount-to-walk transitions.
 */
export namespace AutoMovieMotionHousehold {
  /** Shared cyclic loop parameters for repeated household work motions. */
  export interface IWorkLoop extends IAutoMovieMotionStart {
    /** Who performs the task. */
    readonly body: IAutoMovieMotionBody;

    /** Duration of one complete work stroke cycle in seconds. */
    readonly period: IAutoMovieStagingNumber;

    /**
     * Number of repeated cycles.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Optional ramp-in duration in seconds. Defaults to `0.2 * period` symbolically. */
    readonly ramp?: IAutoMovieStagingNumber;
  }

  /** Wiping a table or tray surface in cyclic side-to-side strokes. */
  export interface IWipeSurface extends IWorkLoop {
    /** Working hand holding the cloth. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide;

    /** Authored shoulder sweep amplitude in degrees. Defaults to `22`. */
    readonly sweep?: IAutoMovieStagingNumber;

    /** Whether the off-hand rests forward to stabilize the surface. Defaults to `true`. */
    readonly stabilize?: boolean;

    /** Optional cloth/sponge grip held across the loop. */
    readonly grip?: IAutoMovieMotionJoin;
  }

  /**
   * Wipe a surface in smooth cyclic side-to-side strokes, with optional stabilizing off-hand
   * and cloth grip attachment.
   *
   * @returns The act with `begin` and `end`.
   */
  export function wipeSurface(props: IWipeSurface): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      hand = "right",
      sweep: rawSweep = 22,
      stabilize = true,
      grip,
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/wipePeriod", rawPeriod);
    const sweep: IAutoMovieStagingNumber = sharedNumber("@Posture/wipeSweep", rawSweep);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const offHand: AutoMovieBodySide = otherOf(hand);
    const offValues: readonly IAutoMovieStagingValue[] = stabilize
      ? phaseBody.armValues(body, offHand, 36, 12, 0, 58, -18, 0)
      : [];
    const poseAt = (
      abdDelta: IAutoMovieStagingNumber,
      flexDelta: IAutoMovieStagingNumber,
      chestTwist: IAutoMovieStagingNumber,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", 14),
      phaseBody.jointValue(body, "chest", "twist", chestTwist),
      ...phaseBody.armValues(
        body,
        hand,
        phaseBody.offsetBy(48, flexDelta),
        phaseBody.offsetBy(16, abdDelta),
        phaseBody.scale(abdDelta, 0.5),
        phaseBody.offsetBy(56, phaseBody.scale(flexDelta, -0.7)),
        -24,
        0,
      ),
      ...offValues,
    ];
    const center = poseAt(0, 0, 0);
    const outward = poseAt(sweep, phaseBody.scale(sweep, 0.35), phaseBody.scale(sweep, hand === "right" ? -0.3 : 0.3));
    const inward = poseAt(phaseBody.scale(sweep, -0.5), phaseBody.scale(sweep, -0.25), phaseBody.scale(sweep, hand === "right" ? 0.3 : -0.3));
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: center },
              { share: 0.25, values: outward },
              { share: 0.5, values: center },
              { share: 0.75, values: inward },
              { share: 1, values: center },
            ],
          },
        ],
      });
    return withOptionalGrips(start, "wipes", loop, grip === undefined ? [] : [grip]);
  }

  /** Circular stirring motion holding a utensil over a pot or bowl. */
  export interface IStirVessel extends IWorkLoop {
    /** Hand stirring with the utensil. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide;

    /** Stirring loop direction. Defaults to `"clockwise"`. */
    readonly direction?: "clockwise" | "counterclockwise";

    /** Authored circular sweep amplitude in degrees. Defaults to `14`. */
    readonly radius?: IAutoMovieStagingNumber;

    /** Optional utensil grip held across the stirring loop. */
    readonly grip?: IAutoMovieMotionJoin;

    /** Optional off-hand grip steadying the pot or bowl handle. */
    readonly offHandGrip?: IAutoMovieMotionJoin;
  }

  /**
   * Stir a vessel in smooth circular strokes with phase-quadrature shoulder/elbow/wrist motion
   * and stabilizing off-hand posture.
   *
   * @returns The act with `begin` and `end`.
   */
  export function stirVessel(props: IStirVessel): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      hand = "right",
      direction = "clockwise",
      radius: rawRadius = 14,
      grip,
      offHandGrip,
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/stirPeriod", rawPeriod);
    const radius: IAutoMovieStagingNumber = sharedNumber("@Posture/stirRadius", rawRadius);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const offHand: AutoMovieBodySide = otherOf(hand);
    const offValues = phaseBody.armValues(body, offHand, 38, 12, 0, 74, -8, 0);
    const point = (
      flex: IAutoMovieStagingNumber,
      side: IAutoMovieStagingNumber,
      twist: IAutoMovieStagingNumber,
      elbowDelta: IAutoMovieStagingNumber,
      wristRoll: IAutoMovieStagingNumber,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", 12),
      ...phaseBody.armValues(
        body,
        hand,
        phaseBody.offsetBy(44, flex),
        phaseBody.offsetBy(18, side),
        twist,
        phaseBody.offsetBy(72, elbowDelta),
        -12,
        wristRoll,
      ),
      ...offValues,
    ];
    const far = point(radius, 0, 0, phaseBody.scale(radius, -0.8), 0);
    const near = point(phaseBody.negate(radius), 0, 0, phaseBody.scale(radius, 0.8), 0);
    const cwSide = point(0, radius, phaseBody.scale(radius, 0.6), 0, phaseBody.scale(radius, 0.5));
    const ccwSide = point(
      0,
      phaseBody.negate(radius),
      phaseBody.scale(radius, -0.6),
      0,
      phaseBody.scale(radius, -0.5),
    );
    const rightQ = direction === "clockwise" ? cwSide : ccwSide;
    const leftQ = direction === "clockwise" ? ccwSide : cwSide;
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: far },
              { share: 0.25, values: rightQ },
              { share: 0.5, values: near },
              { share: 0.75, values: leftQ },
              { share: 1, values: far },
            ],
          },
        ],
      });
    const grips: IAutoMovieMotionJoin[] = [
      ...(grip === undefined ? [] : [grip]),
      ...(offHandGrip === undefined ? [] : [offHandGrip]),
    ];
    return withOptionalGrips(start, "stirs", loop, grips);
  }

  /** Two-hand rolling-pin push/pull cycle across a work surface. */
  export interface IRollDough extends IWorkLoop {
    /** Authored forward reach stroke amplitude in degrees. Defaults to `24`. */
    readonly stroke?: IAutoMovieStagingNumber;

    /** Authored forward chest lean amplitude in degrees. Defaults to `10`. */
    readonly lean?: IAutoMovieStagingNumber;

    /** Optional left/right rolling-pin grips held across the loop. */
    readonly grips?: readonly IAutoMovieMotionJoin[];
  }

  /**
   * Roll dough with symmetric two-hand push/pull strokes and coupled torso follow-through.
   *
   * @returns The act with `begin` and `end`.
   */
  export function rollDough(props: IRollDough): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      stroke: rawStroke = 24,
      lean: rawLean = 10,
      grips = [],
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/rollPeriod", rawPeriod);
    const stroke: IAutoMovieStagingNumber = sharedNumber("@Posture/rollStroke", rawStroke);
    const lean: IAutoMovieStagingNumber = sharedNumber("@Posture/rollLean", rawLean);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const pose = (
      factor: number,
      elbowFactor: number,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", phaseBody.offsetBy(14, phaseBody.scale(lean, factor))),
      ...phaseBody.armValues(
        body,
        "left",
        phaseBody.offsetBy(38, phaseBody.scale(stroke, factor)),
        10,
        0,
        phaseBody.offsetBy(68, phaseBody.scale(stroke, elbowFactor)),
        -28,
        0,
      ),
      ...phaseBody.armValues(
        body,
        "right",
        phaseBody.offsetBy(38, phaseBody.scale(stroke, factor)),
        10,
        0,
        phaseBody.offsetBy(68, phaseBody.scale(stroke, elbowFactor)),
        -28,
        0,
      ),
    ];
    const back = pose(-0.4, 0.4);
    const mid = pose(0.3, -0.3);
    const out = pose(1, -1);
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: back },
              { share: 0.25, values: mid },
              { share: 0.5, values: out },
              { share: 0.75, values: mid },
              { share: 1, values: back },
            ],
          },
        ],
      });
    return withOptionalGrips(start, "rolls", loop, grips);
  }

  /** Wrist-driven rhythmic board chopping with stabilizing off-hand. */
  export interface IChopBoard extends IWorkLoop {
    /** Cutting hand holding the knife. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide;

    /** Authored wrist and forearm lift amplitude in degrees. Defaults to `26`. */
    readonly lift?: IAutoMovieStagingNumber;

    /** Optional knife grip held across the chopping loop. */
    readonly grip?: IAutoMovieMotionJoin;
  }

  /**
   * Chop rhythmically on a cutting board with crisp wrist/forearm strokes and a steady
   * stabilizing off-hand.
   *
   * @returns The act with `begin` and `end`.
   */
  export function chopBoard(props: IChopBoard): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      hand = "right",
      lift: rawLift = 26,
      grip,
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/chopPeriod", rawPeriod);
    const lift: IAutoMovieStagingNumber = sharedNumber("@Posture/chopLift", rawLift);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const offHand: AutoMovieBodySide = otherOf(hand);
    const offValues = phaseBody.armValues(body, offHand, 36, 10, 0, 82, -22, 0);
    const pose = (
      elbowFlex: IAutoMovieStagingNumber,
      wristFlex: IAutoMovieStagingNumber,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", 14),
      phaseBody.jointValue(body, "head", "nod", 20),
      ...phaseBody.armValues(
        body,
        hand,
        34,
        10,
        0,
        elbowFlex,
        wristFlex,
        0,
      ),
      ...offValues,
    ];
    const down = pose(76, -14);
    const raised = pose(
      phaseBody.offsetBy(76, phaseBody.scale(lift, 0.55)),
      phaseBody.offsetBy(-14, lift),
    );
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: down },
              { share: 0.45, values: raised },
              { share: 0.72, values: down },
              { share: 1, values: down },
            ],
          },
        ],
      });
    return withOptionalGrips(start, "chops", loop, grip === undefined ? [] : [grip]);
  }

  /** Two-hand yard raking, sweeping, or shoveling cycle. */
  export interface IRakeSweep extends IWorkLoop {
    /** Lower lead hand on the shaft. Defaults to `"right"`. */
    readonly lead?: AutoMovieBodySide;

    /** Authored arm and trunk sweep amplitude in degrees. Defaults to `22`. */
    readonly sweep?: IAutoMovieStagingNumber;

    /** Optional two-hand shaft grips held across the raking/sweeping loop. */
    readonly grips?: readonly IAutoMovieMotionJoin[];
  }

  /**
   * Perform a two-hand yard raking, sweeping, or shoveling cycle with asymmetric shaft posture
   * and rhythmic trunk twist.
   *
   * @returns The act with `begin` and `end`.
   */
  export function rakeSweep(props: IRakeSweep): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      lead = "right",
      sweep: rawSweep = 22,
      grips = [],
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/rakePeriod", rawPeriod);
    const sweep: IAutoMovieStagingNumber = sharedNumber("@Posture/rakeSweep", rawSweep);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const upper: AutoMovieBodySide = otherOf(lead);
    const pose = (
      chestFlex: IAutoMovieStagingNumber,
      chestTwist: IAutoMovieStagingNumber,
      leadShoulder: IAutoMovieStagingNumber,
      leadElbow: IAutoMovieStagingNumber,
      upperShoulder: IAutoMovieStagingNumber,
      upperElbow: IAutoMovieStagingNumber,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", chestFlex),
      phaseBody.jointValue(body, "chest", "twist", chestTwist),
      ...phaseBody.armValues(body, lead, leadShoulder, 12, 0, leadElbow, -10, 0),
      ...phaseBody.armValues(body, upper, upperShoulder, 10, 0, upperElbow, -6, 0),
    ];
    const ready = pose(16, 0, 42, 44, 22, 76);
    const reachOut = pose(
      phaseBody.offsetBy(16, phaseBody.scale(sweep, 0.4)),
      phaseBody.scale(sweep, lead === "right" ? 0.55 : -0.55),
      phaseBody.offsetBy(42, sweep),
      phaseBody.offsetBy(44, phaseBody.scale(sweep, -0.65)),
      phaseBody.offsetBy(22, phaseBody.scale(sweep, 0.7)),
      phaseBody.offsetBy(76, phaseBody.scale(sweep, -0.5)),
    );
    const pullBack = pose(
      phaseBody.offsetBy(16, phaseBody.scale(sweep, -0.28)),
      phaseBody.scale(sweep, lead === "right" ? -0.385 : 0.385),
      phaseBody.offsetBy(42, phaseBody.scale(sweep, -0.7)),
      phaseBody.offsetBy(44, phaseBody.scale(sweep, 0.455)),
      phaseBody.offsetBy(22, phaseBody.scale(sweep, -0.49)),
      phaseBody.offsetBy(76, phaseBody.scale(sweep, 0.35)),
    );
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: ready },
              { share: 0.35, values: reachOut },
              { share: 0.75, values: pullBack },
              { share: 1, values: ready },
            ],
          },
        ],
      });
    return withOptionalGrips(start, "rakes", loop, grips);
  }

  /** Cyclic lever pumping with a grasped handle. */
  export interface IHandPump extends IWorkLoop {
    /** Hand(s) pumping the lever. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide | "both";

    /** Authored vertical pump stroke amplitude in degrees. Defaults to `32`. */
    readonly stroke?: IAutoMovieStagingNumber;

    /** Optional hand-to-handle contact held across the pumping loop. */
    readonly grip?: IAutoMovieMotionJoin;

    /** Optional lever coordinate driven in exact phase lock on the same clock. */
    readonly drive?: {
      readonly coordinate: IAutoMovieCoordinateReference;
      readonly low: IAutoMovieStagingNumber;
      readonly high: IAutoMovieStagingNumber;
    };
  }

  /**
   * Pump a lever handle cyclically with synchronized arm, torso, and optional lever-joint motion.
   *
   * @returns The act with `begin` and `end`.
   */
  export function handPump(props: IHandPump): IAutoMovieStagingGroup {
    const {
      body,
      period: rawPeriod,
      count,
      hand = "right",
      stroke: rawStroke = 32,
      grip,
      drive,
      ramp: rawRamp,
      ...start
    } = props;
    const period: IAutoMovieStagingNumber = sharedNumber("@Posture/pumpPeriod", rawPeriod);
    const stroke: IAutoMovieStagingNumber = sharedNumber("@Posture/pumpStroke", rawStroke);
    const ramp: IAutoMovieStagingNumber = rawRamp ?? phaseBody.scale(period, 0.2);
    const activeSides: readonly AutoMovieBodySide[] =
      hand === "both" ? ["left", "right"] : [hand];
    const pose = (
      chestFlex: IAutoMovieStagingNumber,
      shoulderFlex: IAutoMovieStagingNumber,
      elbowFlex: IAutoMovieStagingNumber,
    ): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => [
      phaseBody.jointValue(body, "chest", "flexion", chestFlex),
      ...activeSides.flatMap((side) =>
        phaseBody.armValues(body, side, shoulderFlex, 10, 0, elbowFlex, -12, 0)),
    ];
    const mid = pose(12, 48, 56);
    const high = pose(
      phaseBody.offsetBy(12, phaseBody.scale(stroke, -0.22)),
      phaseBody.offsetBy(48, stroke),
      phaseBody.offsetBy(56, phaseBody.scale(stroke, -0.45)),
    );
    const low = pose(
      phaseBody.offsetBy(12, phaseBody.scale(stroke, 0.187)),
      phaseBody.offsetBy(48, phaseBody.scale(stroke, -0.85)),
      phaseBody.offsetBy(56, phaseBody.scale(stroke, 0.3825)),
    );
    const leverVoice: readonly AutoMovieMotionPosture.IGroove.IVoice[] =
      drive === undefined
        ? []
        : (() => {
            const leverMid: IAutoMovieStagingNumber = sum(
              { value: drive.low, factor: 0.5 },
              { value: drive.high, factor: 0.5 },
            );
            const leverAt = (val: IAutoMovieStagingNumber): readonly [IAutoMovieStagingValue] => [
              { of: drive.coordinate.of, ...(drive.coordinate.axis === undefined ? {} : { axis: drive.coordinate.axis }), value: val },
            ];
            return [
              {
                phase: 0,
                body: drive.coordinate.body,
                pace: { type: "keyed" as const },
                ramp,
                keys: [
                  { share: 0, values: leverAt(leverMid) },
                  { share: 0.25, values: leverAt(drive.high) },
                  { share: 0.75, values: leverAt(drive.low) },
                  { share: 1, values: leverAt(leverMid) },
                ],
              },
            ];
          })();
    const loop = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.groove({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        period: { prefers: period },
        count,
        voices: [
          {
            phase: 0,
            body: bodyOf.id(body),
            pace: { type: "keyed" },
            ramp,
            keys: [
              { share: 0, values: mid },
              { share: 0.25, values: high },
              { share: 0.75, values: low },
              { share: 1, values: mid },
            ],
          },
          ...leverVoice,
        ],
      });
    return withOptionalGrips(start, "pumps", loop, grip === undefined ? [] : [grip]);
  }

  /** Step up to a drawer, grasp the handle, pull open, reach inside, and close. */
  export interface IDrawerReach extends IAutoMovieMotionStart {
    /** Who operates the drawer. */
    readonly body: IAutoMovieMotionBody;

    /** Total duration across step-up, grasp, open, reach-in, close, and settle in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Hand operating the drawer handle. Defaults to `"right"`. */
    readonly hand?: AutoMovieBodySide;

    /** Forward step-up distance in metres (0 for already standing at the drawer). Defaults to `0.35`. */
    readonly approach?: IAutoMovieStagingNumber;

    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;

    /** Optional drawer handle grip and slide coordinate driven in sync. */
    readonly drawer?: {
      readonly grip: IAutoMovieMotionJoin;
      readonly coordinate: IAutoMovieCoordinateReference;
      readonly closed: IAutoMovieStagingNumber;
      readonly open: IAutoMovieStagingNumber;
    };
  }

  /**
   * Step up to a drawer, grasp its handle, pull it open, reach inside with the opposite hand,
   * push it closed, and settle cleanly.
   *
   * @returns The act with `begin`, `off`, `mid`, `land`, `grasped`, `opened`, `reached`,
   *   `closed`, `settled`, and `end`.
   */
  export function drawerReach(props: IDrawerReach): IAutoMovieStagingGroup {
    const {
      body,
      duration,
      hand = "right",
      approach = 0.35,
      support,
      drawer,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const reachHand: AutoMovieBodySide = otherOf(hand);
    const { swingChain, stanceChain } = phaseBody.legPair(chains, "left");
    const graspPose: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 10),
      phaseBody.channel(body, "head", "nod", 12),
      ...phaseBody.armChannels(body, hand, 52, 8, 0, 40, 0, 0),
      ...phaseBody.armChannels(body, reachHand, 8, 8, 0, 20, 0, 0),
    ];
    const openPose: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 4),
      phaseBody.channel(body, "head", "nod", 16),
      ...phaseBody.armChannels(body, hand, 16, 12, 0, 92, 0, 0),
      ...phaseBody.armChannels(body, reachHand, 22, 10, 0, 42, 0, 0),
    ];
    const reachPose: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 16),
      phaseBody.channel(body, "head", "nod", 22),
      ...phaseBody.armChannels(body, hand, 16, 12, 0, 88, 0, 0),
      ...phaseBody.armChannels(body, reachHand, 62, 6, 0, 42, -16, 0),
    ];
    const sequence = (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ): IAutoMovieStagingGroup =>
      AutoMovieMotionPosture.phase({
        id,
        location: start.location,
        from,
        ...(until === undefined ? {} : { until }),
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        travel: approach,
        chains,
        repeat: {
          count: 1,
          cycle: [
            {
              weight: 1,
              advance: 1,
              keys: [
                {
                  name: "off",
                  phase: 0.08,
                  root: { progress: 0.15, offset: { x: -0.02, y: -0.015 } },
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "mid",
                  phase: 0.18,
                  root: { progress: 0.55, offset: { x: -0.02, y: 0.005 } },
                  targets: [
                    { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                    { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift: 0.07 },
                  ],
                },
                {
                  name: "land",
                  phase: 0.28,
                  root: { progress: 1, offset: { x: 0, y: -0.01 } },
                  targets: [
                    { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                    { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: 1 },
                  ],
                },
                {
                  name: "grasped",
                  phase: 0.42,
                  root: { progress: 1, offset: { x: 0, y: 0 } },
                  channels: graspPose,
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "opened",
                  phase: 0.58,
                  root: { progress: 1, offset: { x: 0, y: 0, z: -0.04 } },
                  channels: openPose,
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "reached",
                  phase: 0.74,
                  root: { progress: 1, offset: { x: 0, y: -0.02, z: 0 } },
                  channels: reachPose,
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "closed",
                  phase: 0.88,
                  root: { progress: 1, offset: { x: 0, y: 0 } },
                  channels: graspPose,
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "settled",
                  phase: 1,
                  root: { progress: 1, offset: { x: 0, y: 0 } },
                  channels: phaseBody.upperRestChannels(body, true),
                  targets: phaseBody.bothPlanted(chains),
                },
              ],
            },
          ],
        },
      });
    if (drawer === undefined) {
      return sequence(start.id, start.from, start.until);
    }
    const coord = drawer.coordinate;
    const axisPart = coord.axis === undefined ? {} : { axis: coord.axis };
    return act(start, () => ({
      moments: [
        after("grasped", at("way/actor/grasped"), 0),
        after("opened", at("way/actor/opened"), 0),
        after("reached", at("way/actor/reached"), 0),
        after("closed", at("way/actor/closed"), 0),
        after("end", at("way/actor/end"), 0),
      ],
      way: [
        sequence("actor", at("begin")),
        AutoMovieMotionContact.hold({
          ...drawer.grip,
          id: "handle",
          location: start.location,
          from: at("begin"),
          arrives: at("actor/grasped"),
          lasts: at("actor/closed"),
          stance: UNSTATED,
        }),
        AutoMovieMotionPosture.play({
          id: "slide",
          location: start.location,
          from: at("actor/grasped"),
          body: coord.body,
          pace: { type: "keyed" },
          keys: [
            { when: 0, values: [{ of: coord.of, ...axisPart, value: drawer.closed }] },
            { when: at("actor/opened"), values: [{ of: coord.of, ...axisPart, value: drawer.open }] },
            { when: at("actor/reached"), values: [{ of: coord.of, ...axisPart, value: drawer.open }] },
            { when: at("actor/closed"), values: [{ of: coord.of, ...axisPart, value: drawer.closed }] },
          ],
        }),
      ],
    }));
  }

  /** Across-table object handover between two actors on one shared clock. */
  export interface ITablePass extends IAutoMovieMotionStart {
    /** Actor passing the object across the table. */
    readonly giver: IAutoMovieMotionBody;

    /** Actor receiving the object across the table. */
    readonly receiver: IAutoMovieMotionBody;

    /** Total duration across extend, transfer dwell, and return in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Hand of the giver offering the object. Defaults to `"right"`. */
    readonly giverHand?: AutoMovieBodySide;

    /** Hand of the receiver accepting the object. Defaults to `"right"`. */
    readonly receiverHand?: AutoMovieBodySide;

    /** Authored forward torso lean across the table in degrees. Defaults to `18`. */
    readonly lean?: IAutoMovieStagingNumber;

    /** Optional prop handover contact synchronized to `offered` and `taken`. */
    readonly exchange?: {
      readonly giverGrip: IAutoMovieMotionJoin | null;
      readonly receiverGrip: IAutoMovieMotionJoin;
      readonly holds?: AutoMovieMotionWhen | null;
    };
  }

  /**
   * Pass an object across a table between two actors on one shared clock.
   *
   * Writes only upper-body torso/arm/head channels so it composes seamlessly whether the
   * actors are seated or standing.
   *
   * @returns The act with `begin`, `offered`, `taken`, and `end`.
   */
  export function tablePass(props: ITablePass): IAutoMovieStagingGroup {
    const {
      giver,
      receiver,
      duration: rawDuration,
      giverHand = "right",
      receiverHand = "right",
      lean: rawLean = 18,
      exchange,
      ...start
    } = props;
    const duration: IAutoMovieStagingNumber = sharedNumber("@Household/passDuration", rawDuration);
    const lean: IAutoMovieStagingNumber = sharedNumber("@Household/passLean", rawLean);
    const offerPose = (
      actor: IAutoMovieMotionBody,
      hand: AutoMovieBodySide,
      reachFlex: number,
      elbowFlex: number,
    ): readonly IAutoMovieStagingPhasePose.IChannel[] => [
      phaseBody.channel(actor, "chest", "flexion", lean),
      phaseBody.channel(actor, "head", "nod", 8),
      ...phaseBody.armChannels(actor, hand, reachFlex, 8, 0, elbowFlex, -10, 0),
    ];
    const restPose = (
      actor: IAutoMovieMotionBody,
      hand: AutoMovieBodySide,
    ): readonly IAutoMovieStagingPhasePose.IChannel[] => [
      phaseBody.channel(actor, "chest", "flexion", 0),
      phaseBody.channel(actor, "head", "nod", 0),
      ...phaseBody.armChannels(actor, hand, 0, 0, 0, 0, 0, 0),
    ];
    const receiveHoldPose: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(receiver, "chest", "flexion", 0),
      phaseBody.channel(receiver, "head", "nod", 0),
      ...phaseBody.armChannels(receiver, receiverHand, 22, 8, 0, 74, -8, 0),
    ];
    return act(start, () => ({
      moments: [
        after("offered", at("way/giver/offered"), 0),
        after("taken", at("way/giver/taken"), 0),
        after("end", at("way/giver/end"), 0),
      ],
      way: [
        AutoMovieMotionPosture.phase({
          id: "giver",
          location: start.location,
          from: at("begin"),
          body: bodyOf.id(giver),
          duration,
          repeat: {
            count: 1,
            cycle: [
              {
                weight: 1,
                keys: [
                  { name: "offered", phase: 0.35, channels: offerPose(giver, giverHand, 68, 28) },
                  { name: "taken", phase: 0.65, channels: offerPose(giver, giverHand, 68, 28) },
                  { name: "settled", phase: 1, channels: restPose(giver, giverHand) },
                ],
              },
            ],
          },
        }),
        AutoMovieMotionPosture.phase({
          id: "receiver",
          location: start.location,
          from: at("begin"),
          body: bodyOf.id(receiver),
          duration,
          repeat: {
            count: 1,
            cycle: [
              {
                weight: 1,
                keys: [
                  { name: "offered", phase: 0.35, channels: offerPose(receiver, receiverHand, 62, 34) },
                  { name: "taken", phase: 0.65, channels: offerPose(receiver, receiverHand, 64, 32) },
                  { name: "settled", phase: 1, channels: receiveHoldPose },
                ],
              },
            ],
          },
        }),
        ...(exchange === undefined
          ? []
          : [
              AutoMovieMotionContact.handOver({
                id: "passes",
                location: start.location,
                from: at("begin"),
                giver: exchange.giverGrip,
                receiver: exchange.receiverGrip,
                arrives: at("giver/offered"),
                overlap: at("giver/taken"),
                lasts: exchange.holds === undefined ? at("end") : exchange.holds,
                place: null,
                stance: UNSTATED,
              }),
            ]),
      ],
    }));
  }

  /** High-stool mounting or sit-to-walk transition. */
  export interface IHighSeat extends IAutoMovieMotionStart {
    /** Who mounts or dismounts the high seat. */
    readonly body: IAutoMovieMotionBody;

    /** `"mount"` perches onto a high stool; `"dismountWalk"` steps down into a smooth walk. */
    readonly mode: "mount" | "dismountWalk";

    /** Total duration across the transition in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Authored vertical pelvis offset delta for the high perch in metres. Defaults to `0.12`. */
    readonly seatHeight?: IAutoMovieStagingNumber;

    /** Forward walking distance in metres for `"dismountWalk"`. Defaults to `0.9`. */
    readonly distance?: IAutoMovieStagingNumber;

    /**
     * Number of walk steps after dismounting in `"dismountWalk"`. Defaults to `3`.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps?: number;

    /** Leading foot. Defaults to `"left"`. */
    readonly first?: AutoMovieBodySide;

    /** Optional stationary or moving support reference frame. */
    readonly support?: IAutoMovieFrameReference;
  }

  /**
   * Mount a high stool or transition smoothly from a high seat into a forward walk.
   *
   * @returns The act with `begin`, phase beat moments, `settled`, and `end`.
   */
  export function highSeat(props: IHighSeat): IAutoMovieStagingGroup {
    const {
      body,
      mode,
      duration,
      seatHeight: rawHeight = 0.12,
      distance = 0.9,
      steps: count = 3,
      first = "left",
      support,
      ...start
    } = props;
    const chains = phaseBody.legChains(body);
    const second: AutoMovieBodySide = otherOf(first);
    const seatHeight: IAutoMovieStagingNumber = sharedNumber("@Posture/highSeatHeight", rawHeight);
    if (mode === "mount") {
      const { swingChain, stanceChain } = phaseBody.legPair(chains, first);
      const liftY: IAutoMovieStagingNumber = phaseBody.scale(seatHeight, 0.55);
      const perchArms: readonly IAutoMovieStagingPhasePose.IChannel[] = [
        phaseBody.channel(body, "chest", "flexion", 4),
        ...phaseBody.armChannels(body, "left", 16, 12, 0, 44, 0, 0),
        ...phaseBody.armChannels(body, "right", 16, 12, 0, 44, 0, 0),
      ];
      return AutoMovieMotionPosture.phase({
        ...start,
        body: bodyOf.id(body),
        ...(support !== undefined ? { support } : {}),
        duration,
        chains,
        repeat: {
          count: 1,
          cycle: [
            {
              weight: 1,
              keys: [
                {
                  name: "gather",
                  phase: 0.25,
                  root: { offset: { y: -0.06, z: -0.04 } },
                  channels: [
                    phaseBody.channel(body, "chest", "flexion", 14),
                    ...phaseBody.armChannels(body, "left", 24, 16, 0, 36, 0, 0),
                    ...phaseBody.armChannels(body, "right", 24, 16, 0, 36, 0, 0),
                  ],
                  targets: phaseBody.bothPlanted(chains),
                },
                {
                  name: "mount",
                  phase: 0.65,
                  root: { offset: { y: liftY, z: -0.10 } },
                  channels: perchArms,
                  targets: [
                    { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
                    { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift: 0.14 },
                  ],
                },
                {
                  name: "perched",
                  phase: 1,
                  root: { offset: { y: phaseBody.scale(seatHeight, -0.35), z: -0.12 } },
                  channels: perchArms,
                  targets: [
                    { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant", offset: { y: phaseBody.scale(seatHeight, 0.5), z: 0.04 } },
                    { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", offset: { y: phaseBody.scale(seatHeight, 0.5), z: 0.04 } },
                  ],
                },
              ],
            },
          ],
        },
        settle: {
          weight: 0.35,
          keys: [
            {
              name: "settled",
              phase: 1,
              root: { offset: { y: phaseBody.scale(seatHeight, -0.35), z: -0.12 } },
              channels: perchArms,
              targets: phaseBody.bothPlanted(chains),
            },
          ],
        },
      });
    }
    const dismountBeat: IAutoMovieStagingPhasePose.IBeat = {
      weight: 1.1,
      advance: 0.35,
      keys: [
        {
          name: "off",
          phase: 0.25,
          root: { progress: 0.05, offset: { y: -0.05 } },
          channels: [
            phaseBody.channel(body, "chest", "flexion", 18),
            ...phaseBody.armChannels(body, "left", 18, 12, 0, 38, 0, 0),
            ...phaseBody.armChannels(body, "right", 18, 12, 0, 38, 0, 0),
          ],
          targets: phaseBody.bothPlanted(chains),
        },
        {
          name: "mid",
          phase: 0.65,
          root: { progress: 0.2, offset: { y: -0.03 } },
          channels: [phaseBody.channel(body, "chest", "flexion", 10)],
          targets: [
            { chain: (first === "left" ? chains[1] : chains[0]).upper, site: (first === "left" ? chains[1] : chains[0]).sites[0], mode: "plant" },
            { chain: (first === "left" ? chains[0] : chains[1]).upper, site: (first === "left" ? chains[0] : chains[1]).sites[0], mode: "swing", progress: 0.5, lift: 0.08 },
          ],
        },
        {
          name: "land",
          phase: 1,
          root: { progress: 0.35, offset: { y: -0.01 } },
          channels: phaseBody.upperRestChannels(body),
          targets: [
            { chain: (first === "left" ? chains[1] : chains[0]).upper, site: (first === "left" ? chains[1] : chains[0]).sites[0], mode: "plant" },
            { chain: (first === "left" ? chains[0] : chains[1]).upper, site: (first === "left" ? chains[0] : chains[1]).sites[0], mode: "plant", progress: 0.35 },
          ],
        },
      ],
    };
    const walkBeat = (
      swing: AutoMovieBodySide,
      isClosing: boolean,
    ): IAutoMovieStagingPhasePose.IBeat => {
      const { swingChain, stanceChain, stance } = phaseBody.legPair(chains, swing);
      const swayX: number = stance === "left" ? 0.025 : -0.025;
      const offYaw: number = swing === "left" ? -3 : 3;
      const landYaw: number = swing === "left" ? 4 : -4;
      const landAdvance: number = isClosing ? 0.5 : 1;
      return {
        weight: 1,
        advance: landAdvance,
        keys: [
          {
            name: "off",
            phase: 0.2,
            root: { progress: 0.15, offset: { x: swayX, y: -0.015 }, yaw: offYaw },
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant" },
            ],
          },
          {
            name: "mid",
            phase: 0.6,
            root: { progress: isClosing ? 0.28 : 0.55, offset: { x: swayX, y: 0.01 }, yaw: 0 },
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "swing", progress: 0.5, lift: 0.08 },
            ],
          },
          {
            name: "land",
            phase: 1,
            root: { progress: landAdvance, offset: { x: 0, y: -0.015 }, yaw: landYaw },
            targets: [
              { chain: stanceChain.upper, site: stanceChain.sites[0], mode: "plant" },
              { chain: swingChain.upper, site: swingChain.sites[0], mode: "plant", progress: landAdvance },
            ],
          },
        ],
      };
    };
    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      ...(support !== undefined ? { support } : {}),
      duration,
      travel: distance,
      chains,
      repeat: {
        count: count + 1,
        first: dismountBeat,
        cycle: [walkBeat(first, false), walkBeat(second, false)],
        last: [walkBeat(first, true), walkBeat(second, true)],
      },
      settle: {
        weight: 0.4,
        advance: 0,
        keys: [
          {
            name: "settled",
            phase: 1,
            root: { progress: 0, offset: { x: 0, y: 0 }, yaw: 0 },
            channels: phaseBody.upperRestChannels(body),
            targets: phaseBody.bothPlanted(chains),
          },
        ],
      },
    });
  }

  /** Wrap a cyclic groove with optional contact holds sharing the exact same `begin`..`end`. */
  function withOptionalGrips(
    start: IAutoMovieMotionStart,
    loopId: string,
    buildLoop: (
      id: string,
      from: IAutoMovieMotionStart["from"],
      until?: IAutoMovieMotionStart["until"],
    ) => IAutoMovieStagingGroup,
    grips: readonly IAutoMovieMotionJoin[],
  ): IAutoMovieStagingGroup {
    if (grips.length === 0) {
      return buildLoop(start.id, start.from, start.until);
    }
    return act(start, () => ({
      moments: [after("end", at(`way/${loopId}/end`), 0)],
      way: [
        buildLoop(loopId, at("begin")),
        ...grips.map((grip, index): StatementDraft =>
          AutoMovieMotionContact.hold({
            ...grip,
            id: `grips${index}`,
            location: start.location,
            from: at("begin"),
            lasts: at("end"),
            stance: UNSTATED,
          })),
      ],
    }));
  }
}
