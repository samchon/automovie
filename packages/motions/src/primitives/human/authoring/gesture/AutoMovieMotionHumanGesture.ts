import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../../internal/gesture/GESTURE_FACES";
import { skinPlace } from "../../../../internal/gesture/skinPlace";
import { mirrorFacing } from "../../../../internal/play/mirrorFacing";
import { reachLength } from "../../../../internal/play/reachLength";
import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/** A gesture's preparation, stroke, hold and retraction on one clock. */
export namespace AutoMovieMotionHumanGesture {
  /** The place a one-hand gesture that does not repeat holds its hand at. */
  export interface IAt {
    /** The position and attitude of the hand. */
    at: IAutoMovieMotionFrameTarget;
  }
  /** The two places a repeated one-hand gesture strokes between. */
  export interface IBetween {
    /** Where each repetition starts, and where the hand is held afterwards. */
    from: IAutoMovieMotionFrameTarget;

    /** The far end of each repetition. */
    to: IAutoMovieMotionFrameTarget;
  }
  /** How far the fingertip rubs along the skin of the head. */
  export interface ISlide {
    /**
     * Metres along the skin between the two ends of each repetition. The tip leaves
     * a round skin by about the square of this over eight of its radii.
     *
     * @exclusiveMinimum 0
     */
    slide: number;
  }
  /** The places of the two hands of a gesture that does not repeat. */
  export interface IPair {
    /** The left hand's position and attitude. */
    left: IAutoMovieMotionFrameTarget;

    /** The right hand's position and attitude. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** The joints a gesture of the trunk or the shoulders writes. */
  export interface IJoints {
    /** Clinical degrees added at the stroke, by bone. */
    angles: IAutoMovieMotionHumanPose.Angles;
  }

  /** The attitudes of a pumped fist: +Z out of the palm and +Y along the knuckles, for a left hand. */
  export interface IFistAttitude {
    /** Held at the place each pump rises to. */
    top: IAutoMovieMotionFrameTargetProportional.IFacing;

    /** Reached at the bottom of each drop. */
    bottom: IAutoMovieMotionFrameTargetProportional.IFacing;
  }

  type Instant = IAutoMovieMotionHumanGesture.Instant;

  type Operand = IAutoMovieMotionHumanOperand<Instant>;

  type Stroke = IAutoMovieMotionHumanGesture.IStroke;

  type Surface = "palm" | "fist";

  /**
   * A fist whose palm faces the midline and whose knuckles come down from
   * halfway up to level, as the forearm does. Directions the author chose.
   */
  export const FIST_PUMP_ATTITUDE = {
    top: { y: { x: 0, y: 1, z: 1 }, z: { x: -1, y: 0, z: 0 } },
    bottom: { y: { x: 0, y: 0, z: 1 }, z: { x: -1, y: 0, z: 0 } },
  } as const satisfies IFistAttitude;

  /** Whole faces a gesture is made with, at their fullest. The weights are authored choices. */
  export const FACES = GESTURE_FACES;

  /** A fist pump whose fist may keep another attitude than {@link FIST_PUMP_ATTITUDE}. */
  export type IFistPump = IAutoMovieMotionHumanGesture.IFistPump & { attitude?: IFistAttitude };

  /** A gesture this builder declares, or a stroke that a production authored whole. */
  export type Props =
    | IAutoMovieMotionHumanGesture.IPoint
    | IAutoMovieMotionHumanGesture.ITouchFace
    | (IAutoMovieMotionHumanGesture.IOneHandRepeated & { kind: "pushGlasses" | "scratchHead" } & ISlide)
    | (IAutoMovieMotionHumanGesture.IOneHand & IAt)
    | (IAutoMovieMotionHumanGesture.IOneHandRepeated & { kind: "wave" | "beckon" } & IBetween)
    | IFistPump
    | IAutoMovieMotionHumanGesture.IPalmsTogether
    | (IAutoMovieMotionHumanGesture.ITwoHands & { kind: "palmsUp" } & IPair)
    | (IAutoMovieMotionHumanGesture.ITwoHands & { kind: "shrug" } & IPair & IJoints)
    | (IAutoMovieMotionHumanGesture.ITwoHandsRepeated & {
        kind: "clap";
        /** Where the palms meet. */
        site: IAutoMovieMotionFrameTarget;
        /** Metres each palm opens away from `site` between claps. */
        apart: number;
      })
    | (IAutoMovieMotionHumanGesture.ITwoHandsRepeated & {
        kind: "rubHands";
        /** Where the palms are pressed together: +X to the body's left, +Z the way the fingers point. */
        site: IAutoMovieMotionFrameTarget;
        /** Metres each palm slides to either side of `site` along the fingers. */
        slide: number;
      })
    | (IAutoMovieMotionHumanGesture.ITwoHandsRepeated & {
        kind: "cheer";
        /** Where each repetition starts and is held. */
        from: IPair;
        /** The far end of each repetition. */
        to: IPair;
      })
    | IAutoMovieMotionHumanGesture.INod
    | IAutoMovieMotionHumanGesture.IShakeHead
    | IAutoMovieMotionHumanGesture.IChinLift
    | IAutoMovieMotionHumanGesture.IBow
    | (IAutoMovieMotionHumanGesture.ITrunk & IJoints)
    | Stroke;

  /**
   * Accept a fully authored stroke or build the stroke of a named gesture.
   *
   * A gesture without a name here is stated as a whole stroke, so it needs no case
   * of its own.
   *
   * @todo Waits for a general play of frame goals, a path and three events in the
   *   compiler. Then each named gesture is a row of such data, and the choice by
   *   name goes.
   */
  export function prepareStroke(props: Props): Stroke {
    if ("operations" in props) return props;
    switch (props.kind) {
      case "point":
        return preparePoint(props);
      case "touchFace":
        return prepareFace(props, props.region);
      case "pushGlasses":
        // The frame rests at the bridge; each repetition starts below it and pushes up to it.
        return prepareFaceSlide(props, "noseBridge", 0, -props.slide);
      case "scratchHead":
        return prepareFaceSlide(
          props,
          props.side === "left" ? "templeLeft" : "templeRight",
          props.slide / 2,
          -props.slide / 2,
        );
      case "raiseHand":
      case "stopPalm":
      case "thumbsDown":
        return prepareOneHand(props);
      case "wave":
      case "beckon":
        return prepareOneHandStroke(props);
      case "fistPump":
        return prepareFistPump(props);
      case "palmsTogether":
        return preparePalmsTogether(props);
      case "palmsUp":
        return preparePalmsUp(props);
      case "shrug":
        return prepareShrug(props);
      case "clap":
        return prepareClap(props);
      case "rubHands":
        return prepareRubHands(props);
      case "cheer":
        return prepareCheer(props);
      case "nod":
        return prepareHeadSwing(props, headAngles(props.swing, bent), false);
      case "shakeHead":
        return prepareHeadSwing(
          props,
          headAngles(props.swing, turned[props.side]),
          true,
        );
      case "chinLift":
        return prepareChinLift(props);
      case "bow":
        return prepareBow(props);
      case "squareShoulders":
      case "slump":
        return prepareTrunk(props);
    }
  }

  /**
   * Present an emblem of one hand at a stated place: the arm carries the hand
   * there, the digits take the shape through the hold, and both return.
   *
   * @param props The hand, the emblem, the place and the timing. `surface` is the
   *   surface of the hand that is brought to the place.
   * @returns The stroke of the presentation.
   */
  export function emblemPose(props: IAt & {
    side: AutoMovieHumanSide;
    emblem: IAutoMovieMotionHumanHandShape.Emblem;
    surface?: Surface;
    hold: number;
    approach?: IAutoMovieMotionHumanReachTiming;
    retract?: IAutoMovieMotionHumanReachTiming;
    manner?: IAutoMovieMotionManner;
  }): Stroke {
    const { side, at, surface = "palm", hold, manner } = props;
    return {
      clock: travelClock(props, travel(side, at, surface), 0, hold, manner),
      operations: [
        held(side, at, surface),
        AutoMovieMotionHumanHand.emblem<Instant>({
          side,
          emblem: props.emblem,
          form: "strokeStart",
          release: "retract",
          start: "start",
          back: "end",
        }),
      ],
    };
  }

  /** The measured travel of one hand to its target. */
  function travel(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    surface: Surface | "indexTip",
  ): IAutoMovieMotionHumanPhasesTransport {
    return {
      type: "transport",
      reach: {
        type: "effector",
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target,
        effector: { type: "hand", side, surface },
      },
    };
  }

  /** The measured travel of each of two hands to its own target. */
  function travels(
    { left, right }: IPair,
    surface: Surface,
  ): readonly IAutoMovieMotionHumanPhasesTransport[] {
    return [travel("left", left, surface), travel("right", right, surface)];
  }

  /** The length of a travel that ends when the last hand arrives. */
  function arrival(
    authored: IAutoMovieMotionHumanReachTiming | undefined,
    measured: readonly IAutoMovieMotionHumanPhasesTransport[],
  ): IAutoMovieMotionHumanPhases.Length {
    return typeof authored === "number"
      ? authored
      : {
          type: "longest",
          of: measured.map((one) => reachLength(authored, one)),
        };
  }

  /** The length of a stated number of repetitions, each `cycle` seconds. */
  function repeated(
    { count, cycle }: { count: number; cycle: number },
  ): IAutoMovieMotionHumanPhasesPaced {
    return {
      type: "paced",
      amount: count,
      pace: { amount: 1, seconds: cycle },
    };
  }

  /** The four phases of a gesture whose hands travel to their first place. */
  function travelClock(
    props: { approach?: IAutoMovieMotionHumanReachTiming; retract?: IAutoMovieMotionHumanReachTiming },
    measured: IAutoMovieMotionHumanPhasesTransport | readonly IAutoMovieMotionHumanPhasesTransport[],
    stroke: 0 | IAutoMovieMotionHumanPhasesPaced,
    hold: number,
    manner: IAutoMovieMotionManner | undefined,
  ): IAutoMovieMotionHumanPhases.ISequence<IAutoMovieMotionHumanGesture.Phase> {
    const length = (
      authored: IAutoMovieMotionHumanReachTiming | undefined,
    ): IAutoMovieMotionHumanPhases.Length =>
      "reach" in measured
        ? reachLength(authored, measured)
        : arrival(authored, measured);
    const prepare: IAutoMovieMotionHumanPhases.Length = length(props.approach);
    const retract: IAutoMovieMotionHumanPhases.Length = props.retract === undefined
      ? prepare
      : length(props.retract);
    return {
      phases: [
        {
          name: "prepare",
          length: prepare,
          ...(typeof prepare === "number" ? { fixed: true } : {}),
        },
        {
          name: "strokeStart",
          length: stroke,
          ...(stroke === 0 ? { still: true } : { fixed: true }),
        },
        { name: "strokeEnd", length: hold, still: true, fixed: true },
        {
          name: "retract",
          length: retract,
          ...(typeof retract === "number" ? { fixed: true } : {}),
        },
      ],
      ...(manner === undefined ? {} : { manner }),
    };
  }

  /** The phases of a movement of the trunk or the head that rises to a stroke. */
  function bodyClock(
    props: IAutoMovieMotionHumanGesture.IBody,
  ): IAutoMovieMotionHumanPhases.ISequence<IAutoMovieMotionHumanGesture.Phase> {
    const { approach, retract = approach, hold, manner } = props;
    return {
      phases: [
        { name: "prepare", length: approach },
        { name: "strokeStart", length: 0, still: true },
        { name: "strokeEnd", length: hold, still: true },
        { name: "retract", length: retract },
      ],
      ...(manner === undefined ? {} : { manner }),
    };
  }

  function handGoal(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    surface: Surface,
  ) {
    return {
      effector: { type: "hand" as const, side, surface },
      target,
      align: "frame" as const,
    };
  }

  /** The arm holds its hand at the target from the stroke to the retraction. */
  function held(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    surface: Surface,
  ): Operand {
    return AutoMovieMotionHumanReach.arm<Instant>({
      side,
      back: "end",
      stages: [
        {
          type: "goal",
          start: "strokeStart",
          end: "retract",
          goal: handGoal(side, target, surface),
        },
      ],
    });
  }

  /** The stages of one hand that strokes between two places and is held at the first. */
  function strokeStages(
    from: IAutoMovieMotionHumanEffectorGoal,
    to: IAutoMovieMotionHumanEffectorGoal,
    count: number,
  ): IAutoMovieMotionHumanReach.IStage<Instant>[] {
    return [
      { type: "goal", start: "strokeStart", goal: from },
      {
        type: "stroke",
        start: "strokeStart",
        end: "strokeEnd",
        count,
        stroke: { type: "between", from, to },
      },
      { type: "goal", start: "strokeEnd", end: "retract", goal: from },
    ];
  }

  function bothStrokes(
    from: IPair,
    to: IPair,
    count: number,
    surface: Surface,
  ): Operand {
    const stages = (
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanReach.IStage<Instant>[] =>
      strokeStages(
        handGoal(side, from[side], surface),
        handGoal(side, to[side], surface),
        count,
      );
    return AutoMovieMotionHumanReach.both<Instant>({
      left: { side: "left", back: "end", stages: stages("left") },
      right: { side: "right", back: "end", stages: stages("right") },
    });
  }

  function bothHeld(pair: IPair, surface: Surface): Operand {
    return AutoMovieMotionHumanReach.both<Instant>({
      left: {
        side: "left",
        back: "end",
        stages: [
          {
            type: "goal",
            start: "strokeStart",
            end: "retract",
            goal: handGoal("left", pair.left, surface),
          },
        ],
      },
      right: {
        side: "right",
        back: "end",
        stages: [
          {
            type: "goal",
            start: "strokeStart",
            end: "retract",
            goal: handGoal("right", pair.right, surface),
          },
        ],
      },
    });
  }

  /** The emblem of each moving hand, when the gesture states one. */
  function emblems(
    sides: readonly AutoMovieHumanSide[],
    emblem: IAutoMovieMotionHumanHandShape.Emblem | undefined,
  ): Operand[] {
    if (emblem === undefined) return [];
    return sides.map((side) =>
      AutoMovieMotionHumanHand.emblem<Instant>({
        side,
        emblem,
        form: "strokeStart",
        release: "retract",
        start: "start",
        back: "end",
      }),
    );
  }

  /** The working fist of one hand. */
  function fist(side: AutoMovieHumanSide): Operand {
    return AutoMovieMotionHumanHand.shape<Instant>({
      side,
      shape: "fist",
      start: "strokeStart",
      end: "retract",
    });
  }

  /** The target turned in the plane of the hand's own palm. */
  function turnedTarget(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    turn: number | undefined,
  ): IAutoMovieMotionFrameTarget {
    if (turn === undefined) return target;
    return {
      type: "turn",
      of: target,
      from: target,
      to: {
        type: "offset",
        of: target,
        transform: {
          position: { x: 0, y: 0, z: 1 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      degrees: side === "right" ? turn : -turn,
    };
  }

  function preparePoint(props: IAutoMovieMotionHumanGesture.IPoint): Stroke {
    const { side, target, hold, manner } = props;
    return {
      clock: travelClock(
        props,
        travel(side, target, "indexTip"),
        0,
        hold,
        manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.point<Instant>({
          side,
          target,
          times: { point: "strokeStart", relax: "end" },
        }),
        ...emblems([side], props.shape),
      ],
    };
  }

  function prepareFace(
    props: IAutoMovieMotionHumanGesture.IHands & { side: AutoMovieHumanSide },
    region: IAutoMovieMotionHumanGestureStroke.FaceRegion,
  ): Stroke {
    const { side, hold, manner } = props;
    return {
      clock: travelClock(
        props,
        travel(side, { type: "site", site: region }, "indexTip"),
        0,
        hold,
        manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.face<Instant>({
          side,
          region,
          contact: "touch",
          start: "strokeStart",
          end: "retract",
        }),
        ...emblems([side], props.shape),
      ],
    };
  }

  /**
   * The index tip rubs along the skin beside a region: from its upper place to its
   * lower one and back in each repetition, and rests at the upper one afterwards.
   * The finger points up the skin.
   *
   * @param props The hand, the repetitions and the timing.
   * @param region The place on the head.
   * @param upper Metres up the skin from the region to the upper place.
   * @param lower Metres up the skin from the region to the lower place.
   */
  function prepareFaceSlide(
    props: IAutoMovieMotionHumanGesture.IOneHandRepeated,
    region: AutoMovieHumanoidRegion,
    upper: number,
    lower: number,
  ): Stroke {
    const { side, count, hold, manner } = props;
    const from = skinPlace(region, { up: { metres: upper } });
    const at = (
      target: IAutoMovieMotionFrameTarget,
    ): IAutoMovieMotionHumanEffectorGoal => ({
      effector: { type: "hand", side, surface: "indexTip" },
      target,
      align: "contact",
      track: "live",
    });
    return {
      clock: travelClock(
        props,
        travel(side, { type: "site", site: region }, "indexTip"),
        repeated(props),
        hold,
        manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.arm<Instant>({
          side,
          back: "end",
          stages: strokeStages(
            at(from),
            at(skinPlace(region, { up: { metres: lower } })),
            count,
          ),
        }),
        ...emblems([side], props.shape),
      ],
    };
  }

  function prepareOneHand(
    props: IAutoMovieMotionHumanGesture.IOneHand & IAt,
  ): Stroke {
    const { side, hold, manner, shape } = props;
    const surface: Surface = props.kind === "thumbsDown" ? "fist" : "palm";
    const at = turnedTarget(side, props.at, props.turn);
    return {
      clock: travelClock(props, travel(side, at, surface), 0, hold, manner),
      operations: [
        held(side, at, surface),
        // A thumb down is the thumb-up shape turned over by its place.
        ...emblems([side], shape ?? (props.kind === "thumbsDown" ? "thumbUp" : undefined)),
      ],
    };
  }

  function prepareOneHandStroke(
    props: IAutoMovieMotionHumanGesture.IOneHandRepeated & IBetween,
  ): Stroke {
    const { side, count, hold, manner } = props;
    const from = turnedTarget(side, props.from, props.turn);
    const to = turnedTarget(side, props.to, props.turn);
    return {
      clock: travelClock(
        props,
        travel(side, from, "palm"),
        repeated(props),
        hold,
        manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.arm<Instant>({
          side,
          back: "end",
          stages: strokeStages(
            handGoal(side, from, "palm"),
            handGoal(side, to, "palm"),
            count,
          ),
        }),
        ...emblems([side], props.shape),
      ],
    };
  }

  function preparePalmsUp(
    props: IAutoMovieMotionHumanGesture.ITwoHands & IPair,
  ): Stroke {
    return {
      clock: travelClock(
        props,
        travels(props, "palm"),
        0,
        props.hold,
        props.manner,
      ),
      operations: [
        bothHeld(props, "palm"),
        ...emblems(["left", "right"], props.shape),
      ],
    };
  }

  function prepareShrug(
    props: IAutoMovieMotionHumanGesture.ITwoHands & IPair & IJoints,
  ): Stroke {
    return {
      clock: travelClock(
        props,
        travels(props, "palm"),
        0,
        props.hold,
        props.manner,
      ),
      operations: [
        attitude(props.angles),
        bothHeld(props, "palm"),
        ...emblems(["left", "right"], props.shape),
      ],
    };
  }

  /**
   * A palm that faces the other hand, apart from the site and along its fingers.
   *
   * @param x Metres along the site's +X, the body's left.
   * @param z Metres along the site's +Z, the way the fingers point.
   */
  function facing(
    site: IAutoMovieMotionFrameTarget,
    x: number,
    z: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTarget {
    // The site's +X is the body's left, so the left palm faces its -X.
    return {
      type: "aimed",
      at: offset(site, x, z),
      toward: offset(site, x + (side === "left" ? -1 : 1), z),
      roll: site,
    };
  }

  function offset(
    of: IAutoMovieMotionFrameTarget,
    x: number,
    z: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of,
      transform: {
        position: { x, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }

  function prepareClap(
    props: Extract<Props, { kind: "clap" }>,
  ): Stroke {
    const { site, apart, count, hold, manner } = props;
    const from: IPair = {
      left: facing(site, apart, 0, "left"),
      right: facing(site, -apart, 0, "right"),
    };
    const to: IPair = {
      left: facing(site, 0, 0, "left"),
      right: facing(site, 0, 0, "right"),
    };
    return {
      clock: travelClock(
        props,
        travels(from, "palm"),
        repeated(props),
        hold,
        manner,
      ),
      operations: [
        bothStrokes(from, to, count, "palm"),
        ...emblems(["left", "right"], props.shape),
      ],
    };
  }

  function prepareRubHands(
    props: Extract<Props, { kind: "rubHands" }>,
  ): Stroke {
    const { site, slide, count, hold, manner } = props;
    const from: IPair = {
      left: facing(site, 0, slide, "left"),
      right: facing(site, 0, -slide, "right"),
    };
    const to: IPair = {
      left: facing(site, 0, -slide, "left"),
      right: facing(site, 0, slide, "right"),
    };
    return {
      clock: travelClock(
        props,
        travels(from, "palm"),
        repeated(props),
        hold,
        manner,
      ),
      operations: [
        bothStrokes(from, to, count, "palm"),
        ...emblems(["left", "right"], props.shape),
      ],
    };
  }

  function prepareCheer(
    props: Extract<Props, { kind: "cheer" }>,
  ): Stroke {
    const { from, to, count, hold, manner, shape } = props;
    const surface: Surface = shape === undefined ? "fist" : "palm";
    return {
      clock: travelClock(
        props,
        travels(from, surface),
        repeated(props),
        hold,
        manner,
      ),
      operations: [
        bothStrokes(from, to, count, surface),
        ...(shape === undefined ? [fist("left"), fist("right")] : emblems(["left", "right"], shape)),
      ],
    };
  }

  /** Added joint angles that rise into the stroke and fall after the hold. */
  function attitude(angles: IAutoMovieMotionHumanPose.Angles): Operand {
    return AutoMovieMotionHumanPose.add<Instant>({
      angles,
      start: "start",
      end: "end",
      rise: { start: "start", end: "strokeStart" },
      fall: { start: "retract", end: "end" },
    });
  }

  function prepareBow(props: IAutoMovieMotionHumanGesture.IBow): Stroke {
    return {
      clock: bodyClock(props),
      operations: [
        {
          type: "trunkLean",
          props: {
            toward: { type: "heading", azimuth: 0 },
            angle: props.depth,
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          },
        },
      ],
    };
  }

  function prepareTrunk(
    props: IAutoMovieMotionHumanGesture.ITrunk & IJoints,
  ): Stroke {
    return { clock: bodyClock(props), operations: [attitude(props.angles)] };
  }

  /** Swing the head from the entered attitude and back to it, once a repetition. */
  function prepareHeadSwing(
    props: IAutoMovieMotionHumanGesture.IHeadSwing,
    angles: IAutoMovieMotionHumanPose.Angles,
    opposite: boolean,
  ): Stroke {
    const { count, keep, hold, manner } = props;
    return {
      clock: {
        phases: [
          { name: "prepare", length: 0 },
          { name: "strokeStart", length: repeated(props) },
          { name: "strokeEnd", length: hold, still: true },
          { name: "retract", length: 0 },
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operations: [
        AutoMovieMotionHumanPose.add<Instant>({
          angles,
          start: "strokeStart",
          end: "strokeEnd",
          repeat: { count, opposite, ...(keep === undefined ? {} : { keep }) },
        }),
      ],
    };
  }

  /** Bend the head back once, hold it there and let it return. */
  function prepareChinLift(
    props: IAutoMovieMotionHumanGesture.IChinLift,
  ): Stroke {
    return {
      clock: bodyClock(props),
      operations: [attitude(headAngles(props.lift, raised))],
    };
  }

  type Clinical = readonly [flexion: number, abduction: number, twist: number];

  function bent(degrees: number): Clinical {
    return [degrees, 0, 0];
  }

  function raised(degrees: number): Clinical {
    return [-degrees, 0, 0];
  }

  /** A positive twist of the head, the neck and the trunk turns left. */
  const turned = {
    left: (degrees: number): Clinical => [0, 0, degrees],
    right: (degrees: number): Clinical => [0, 0, -degrees],
  } as const;

  /** What each joint gives to a movement of the head, on that movement's axis. */
  function headAngles(
    { head, neck, chest }: IAutoMovieMotionHumanGesture.IHeadShare,
    on: (degrees: number) => Clinical,
  ): IAutoMovieMotionHumanPose.Angles {
    return {
      head: on(head),
      ...(neck === undefined ? {} : { neck: on(neck) }),
      ...(chest === undefined ? {} : { chest: on(chest) }),
    };
  }

  function preparePalmsTogether(
    props: IAutoMovieMotionHumanGesture.IPalmsTogether,
  ): Stroke {
    return {
      clock: travelClock(
        props,
        travels({ left: props.site, right: props.site }, "palm"),
        0,
        props.hold,
        props.manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.meet<Instant>({
          contact: "palms",
          site: props.site,
          times: { contact: "strokeStart", release: "retract", back: "end" },
        }),
      ],
    };
  }

  /** Build a fist-pump stroke whose place and attitude are mirrored for a right hand. */
  function prepareFistPump(props: IFistPump): Stroke {
    const { side, count, hold, pump, attitude = FIST_PUMP_ATTITUDE } = props;
    const sign: number = side === "left" ? 1 : -1;
    const top: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: {
        ...pump.place.out,
        ...(pump.place.out.metres === undefined
          ? {}
          : { metres: sign * pump.place.out.metres }),
        ...(pump.place.out.shares === undefined
          ? {}
          : {
              shares: Object.fromEntries(
                Object.entries(pump.place.out.shares).map(
                  ([key, value]) => [key, sign * value],
                ),
              ),
            }),
      },
      y: pump.place.up,
      z: pump.place.forward,
      facing: mirrorFacing(side, attitude.top),
    };
    const bottom: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: top,
      axes: "heading",
      y: { shares: { forearm: -pump.drop } },
      facing: mirrorFacing(side, attitude.bottom),
    };
    return {
      clock: travelClock(
        props,
        travel(side, top, "fist"),
        repeated(props),
        hold,
        props.manner,
      ),
      operations: [
        AutoMovieMotionHumanReach.arm<Instant>({
          side,
          stages: strokeStages(
            handGoal(side, top, "fist"),
            handGoal(side, bottom, "fist"),
            count,
          ),
          start: "start",
          back: "end",
        }),
        fist(side),
      ],
    };
  }
}
