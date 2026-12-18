import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { defineHumanCuts } from "../../../internal/action-cuts/defineHumanCuts";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { strikeTarget } from "../../../internal/striking-actions/strikeTarget";
import type { IThrowDelivery } from "../../../internal/throwing/IThrowDelivery";
import { playThrow } from "../../../internal/throwing/playThrow";
import { playWindmill } from "../../../internal/throwing/playWindmill";
import { armLengths } from "../../../internal/throwing/armLengths";
import { releaseWrist } from "../../../internal/throwing/releaseWrist";
import { THROW_CUTS } from "../../../internal/throwing/THROW_CUTS";
import { THROW_STYLES } from "../../../internal/throwing/THROW_STYLES";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanCourt } from "./AutoMovieMotionHumanCourt";

/** Sports-ball deliveries and receptions. */
export namespace AutoMovieMotionHumanThrowing {
  /** An aimed one-handed delivery of a held sports ball. */
  export interface IStyledThrow {
    /** The throwing hand; the performer's dominant hand when absent. */
    side?: AutoMovieHumanSide;
    /** A portable sphere already held by this hand alone. */
    ball: string;
    /**
     * The release height and angle and the time to release: overarm at 20
     * degrees above the horizontal after 0.65 s, underarm at 40 degrees after
     * 0.60 s, a toss at 50 degrees after 0.50 s (provisional).
     *
     * The thrower's skill and the take vary them. The angle's standard
     * deviation runs from 6 degrees for a novice to 2.5 for an elite, within 10
     * degrees overarm and 12 otherwise. A novice takes a fifth longer. The time
     * scatters by 8 % for a novice and 3 % for an elite.
     */
    style: "overarm" | "underarm" | "toss";
    /** Where the ball's centre is meant to pass, in world metres. */
    target: IAutoMovieVector3;
  }

  /** A short overarm delivery of a held sports ball with one forward stride. */
  export interface IStrideThrow {
    /** The throwing hand, already holding the ball on its own. */
    side: AutoMovieHumanSide;
    /** A rigid portable sphere that flies without drag. */
    ball: string;
    /** How far the opposite foot advances along the entry heading, in metres. */
    stride: number;
    /** Where the ball's centre passes, in world metres ahead of the release. */
    target: IAutoMovieVector3;
    /**
     * Positive speed in world metres per second at the release.
     *
     * @exclusiveMinimum 0
     */
    speed: number;
  }

  /** A staged single-handed pass or toss from standing. */
  export interface IThrow {
    /** The delivering hand. */
    side: AutoMovieHumanSide;
    /** The sports ball held solely in `side`. Omit for an implied pass. */
    ball?: string;
    /** The ball origin's world release frame, or the palm frame for an implied pass. */
    release: IAutoMovieRigidTransform;
    /** Release velocity in world metres per second, with positive magnitude. */
    velocity: IAutoMovieVector3;
    /**
     * Seconds from entry through the wind-up and swing to release, positive.
     *
     * @exclusiveMinimum 0
     */
    deliver: number;
    /**
     * Seconds after release for the follow-through and return, positive.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
    /**
     * Metres beyond the release along `velocity` before the arm returns, positive.
     *
     * @exclusiveMinimum 0
     */
    follow: number;
  }

  /**
   * Deliver a sports ball one-handed from planted feet, at an authored
   * release frame, velocity and clock.
   *
   * The hand winds up, passes through the release frame at the release velocity,
   * follows through and returns. The ball leaves the hand there and the fingers
   * open. An implied pass swings the free palm through the same frame. A stand
   * can cut in from `release`.
   *
   * @param context The standing performer and the authored release and clock.
   * @returns The pass, `release` decisive.
   * @see https://doi.org/10.1016/0021-9290(93)90084-R
   * @see https://doi.org/10.1080/02640410050074304
   * @mechanics delegated
   */
  export function pass(
    context: IAutoMovieMotionHumanActionContext<IThrow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IThrow = context.params;
    return performLayered(context, {
      decisive: "release",
      interrupts: THROW_CUTS,
      timing: {
        phases: [
          { name: "deliver", length: p.deliver, fixed: true, event: false },
          { name: "release", length: p.recover, fixed: true },
        ],
      },
      limbs: [
        AutoMovieMotionHumanCustody.prepareLaunch({
          ...(p.ball === undefined ? {} : { prop: p.ball }),
          sides: [p.side],
          time: "release",
          aim: { type: "velocity", velocity: p.velocity },
          swing: {
            start: "start",
            point: { type: "world", transform: p.release },
            follow: { metres: p.follow },
            end: "end",
          },
        }),
      ],
      effects: [openHand(p.side)],
    });
  }

  /**
   * Throw what the hand holds, or a prop from the working point of a held
   * implement, at a target.
   *
   * The style sets where the hand releases, the release angle and the time to
   * release, each varied by the thrower's skill and the take. The release speed
   * follows from the target, so a farther target is a faster throw. With
   * `implement`, the hand keeps the implement and the separate `prop` leaves
   * from its point. An empty hand mimes the throw. Both feet stay planted, except
   * in the `windmill` style. There the arm swings through one whole circle while
   * the thrower strides forward and drags the other foot after, at one pace for
   * every thrower.
   *
   * @param context The thrower, the target and the throw's options.
   * @returns The throw, `release` decisive.
   * @mechanics delegated
   */
  export function throwObject(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { target, style, hand, prop, angle, attitude, implement } =
      context.params;
    const held: string | undefined = implement?.prop ?? prop;
    const delivery: Omit<IThrowDelivery, "style"> = {
      side:
        hand ??
        (held === undefined
          ? { type: "dominant", limb: "hand" }
          : { type: "holder", prop: held }),
      target: strikeTarget(target),
      ...(prop === undefined ? {} : { prop }),
      ...(angle === undefined ? {} : { angle }),
      ...(attitude === undefined ? {} : { attitude }),
      ...(implement === undefined ? {} : { implement }),
    };
    return style === "windmill"
      ? playWindmill(context, delivery)
      : playThrow(context, { ...delivery, style: style ?? "overarm" });
  }

  /**
   * Deliver a held sports ball overarm, underarm, or as a toss.
   *
   * The ball's centre flies through the target without drag. Both feet stay
   * planted.
   *
   * @param context The thrower, ball, throwing hand, style and aim point.
   * @returns The delivery, `release` decisive.
   * @mechanics delegated
   */
  export function throwBall(
    context: IAutoMovieMotionHumanActionContext<IStyledThrow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IStyledThrow = context.params;
    return playThrow(context, {
      side: p.side ?? { type: "dominant", limb: "hand" },
      prop: p.ball,
      target: {
        type: "world",
        transform: {
          position: p.target,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      style: p.style,
    });
  }

  /**
   * Deliver a held sports ball after one stride from a two-foot ground stand.
   *
   * The foot opposite the throwing hand plants at 0.40 seconds and stays
   * planted through release at 0.65 seconds (the order of Crotin et al., the
   * seconds for a short staged throw). The stance recovers by 1.20 seconds. The
   * centre of the ball flies through the world target at the given release
   * speed.
   *
   * @param context The thrower, held ball, lead-foot travel and world aim.
   * @returns The delivery, `release` decisive.
   * @see https://pubmed.ncbi.nlm.nih.gov/25804970/
   * @mechanics delegated
   */
  export function strideThrow(
    context: IAutoMovieMotionHumanActionContext<IStrideThrow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IStrideThrow = context.params;
    return performLayered(context, {
      decisive: "release",
      interrupts: STRIDE_CUTS,
      timing: {
        phases: [
          { name: "stride", length: 0.4, fixed: true, event: false },
          { name: "plant", length: 0.25, fixed: true },
          { name: "release", length: 0.55, fixed: true },
        ],
      },
      body: [
        AutoMovieMotionHumanStep.lunge({
          side: AutoMovieMotionHumanDominance.other(p.side),
          travel: p.stride,
          start: "stride",
          time: "plant",
          back: "end",
        }),
      ],
      limbs: [
        AutoMovieMotionHumanCustody.prepareLaunch({
          prop: p.ball,
          sides: [p.side],
          time: "release",
          aim: { type: "speed", point: p.target, speed: p.speed },
          swing: {
            start: "start",
            landmark: "wrist",
            point: releaseWrist(p.side, THROW_STYLES.overarm.wrist),
            follow: armLengths(0.12),
            end: "end",
          },
        }),
      ],
      effects: [openHand(p.side)],
    });
  }

  /** A two-palm reception at a named instant of a ball's flight. */
  export interface ICatch {
    /** The source action's anchor, with one launch of the ball. */
    partner: string;
    /** The launched portable sphere. */
    ball: string;
    /**
     * Positive seconds from the launch to interception.
     *
     * @exclusiveMinimum 0
     */
    intercept: number;
  }

  /**
   * Receive a launched sports ball with both palms.
   *
   * @param context The receiver, launch anchor, ball and flight time.
   * @returns The paired reception, `contact` decisive.
   * @see {@link AutoMovieMotionHumanCourt.stageCatch}
   * @mechanics delegated
   */
  export function catchObject(
    context: IAutoMovieMotionHumanActionContext<ICatch>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanCourt.stageCatch({
      ...context,
      params: { ...context.params, hands: ["left", "right"] },
    });
  }

  /** Open the throwing hand as the ball leaves it. */
  function openHand(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof AutoMovieMotionHumanHand.shape<"release">> {
    return AutoMovieMotionHumanHand.shape({
      side,
      shape: "flat",
      start: "release",
    });
  }

  const STRIDE_CUTS = defineHumanCuts({
    rows: [
      {
        target: "any",
        window: { start: "release", end: 1 },
        blend: "smooth",
      },
    ],
  });
}
