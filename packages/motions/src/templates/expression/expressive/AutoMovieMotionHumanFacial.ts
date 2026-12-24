import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanExpressionKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { EMOTION_FACES } from "../../../internal/facial-expression/EMOTION_FACES";
import type { IFacialSided } from "../../../internal/facial-expression/IFacialSided";
import { faceEnvelope } from "../../../internal/facial-expression/faceEnvelope";
import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import { sidedRecipe } from "../../../internal/facial-expression/sidedRecipe";
import { stagedPlay } from "../../../internal/facial-expression/stagedPlay";
import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { skinPlace } from "../../../internal/gesture/skinPlace";
import { CLOSED_LIDS } from "../../../internal/oculomotor/CLOSED_LIDS";
import type { IBlinkStroke } from "../../../internal/oculomotor/IBlinkStroke";
import { blinkOperations } from "../../../internal/oculomotor/blinkOperations";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanFaceExpression } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Acting beats of the face, each a play of its own over the entered posture or
 * a carrier.
 *
 * A beat rises over `rise` seconds, holds for `hold` and leaves over `leave`.
 * The shape of each named face is an exported preset of channel weights, sizes
 * in degrees and seconds, all authored choices, spread into the parameters. A
 * head movement is added to the entered attitude and the eyes follow a stated
 * target.
 *
 * Named instants: `peak` opens the hold and `leave` opens the exit. A face with
 * a `follow` is whole at `full` and gone at `end`.
 *
 * @example
 *   A polite smile.
 *   ```ts
 *   AutoMovieMotionHumanFacial.joy(AutoMovieMotionHumanFacial.JOY.polite);
 *   ```
 */
export namespace AutoMovieMotionHumanFacial {
  /** The seconds and share every beat states. */
  export interface IBeat extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The share of the face that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds in which the face comes. */
    readonly rise: number;

    /** Seconds it stays. */
    readonly hold: number;

    /** Seconds in which it goes. */
    readonly leave: number;
  }

  /** A tilt and a turn of the head to one side, in degrees. */
  export interface IHeadTurn {
    /** Tilt toward {@link toward}. */
    readonly roll: number;

    /** Turn toward {@link toward}. */
    readonly yaw: number;

    /** The side they go to, the person's own. */
    readonly toward: AutoMovieHumanSide;
  }

  /** The head over a beat, in clinical degrees added to the entered attitude. */
  export interface IHead {
    /** Positive bends the chin down, negative lifts it. */
    readonly pitch?: number;

    /** Carry of the level head on the neck: positive forward, negative drawn back. */
    readonly crane?: number;

    /** A tilt and a turn to one side. */
    readonly turn?: IHeadTurn;
  }

  /** The part of a face that comes after the rest and leaves after it. */
  export interface ITrail {
    /** Seconds it comes behind the rest. */
    readonly lag: number;

    /** Seconds it stays on after the rest has gone. */
    readonly linger: number;
  }

  /** One look aside during the hold. */
  export interface IGlance {
    /** What the eyes go to. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** Seconds of the look, there and back. */
    readonly seconds: number;

    /** Whether the eyes go alone or take the head along. */
    readonly recruit: "eyes" | "head";
  }

  /** Cheeks filled with air and let go, in seconds of each stage. */
  export interface IPuff {
    /** Filling the cheeks. */
    readonly fill: number;

    /** Holding the air. */
    readonly keep: number;

    /** Letting it burst out. */
    readonly burst: number;

    /** Settling. */
    readonly settle: number;

    /** Degrees the chest fills with it. */
    readonly chest: number;
  }

  /** A hand that goes to a place of the body during the hold and does something there. */
  export type IGesture = IVisit & (
    | {
        /** The palm laid on it, the index tip on it, or the palm drawn across it once. */
        readonly contact: "cover" | "touch" | "wipe";
      }
    | {
        /** The palm rubbed over it, half the breadth of the hand to one side and back. */
        readonly contact: "rub";

        /**
         * The rubs, there and back.
         *
         * @minimum 1
         * @multipleOf 1
         */
        readonly count: number;
      }
  );

  /** The way of a hand to a place of the body and its stay. */
  export interface IVisit {
    /** The hand, the person's own. */
    readonly side: AutoMovieHumanSide;

    /** The place it goes to. */
    readonly region: AutoMovieHumanoidRegion;

    /** Seconds of the way there. */
    readonly reach: number;

    /** Seconds it stays. */
    readonly stay: number;
  }

  /** A train of closures of the lids inside the hold. */
  export interface IBlinkTrain extends IBlinkStroke {
    /** The closures, a whole number of at least one. */
    readonly count: number;

    /** Seconds of open eyes between two. */
    readonly gap: number;
  }

  /**
   * What a beat moves besides the face.
   *
   * Glances, blinks, a puff and a hand follow each other in this order in the
   * middle of the hold and lengthen it by their own seconds.
   */
  export interface IAccompaniment {
    /** The head. */
    readonly head?: IHead;

    /** Forward bend of the chest in degrees; negative fills it, as on a breath in. */
    readonly chest?: number;

    /**
     * Rise of both shoulders in degrees.
     *
     * @minimum 0
     */
    readonly shoulders?: number;

    /** Repeated dips of the head from the peak to the exit. */
    readonly nod?: { readonly degrees: number; readonly count: number };

    /** Looks aside, one after another. */
    readonly glances?: readonly IGlance[];

    /** Blinks. */
    readonly blink?: IBlinkTrain;

    /** Cheeks filled and let go. */
    readonly puff?: IPuff;

    /** A hand to the body. */
    readonly hand?: IGesture;

    /** What the eyes stay on throughout; not beside {@link glances}. */
    readonly gaze?: IAutoMovieMotionFrameTarget;
  }

  /** A beat of a face that is alike on both sides or written side by side. */
  export interface IShaped extends IBeat, IAccompaniment {
    /** The weight of each channel at full intensity. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Channels that come after the others, such as the cheeks after the lip corners. */
    readonly follow?: ITrail & {
      /** The weight of each of them at full intensity. */
      readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;
    };
  }

  /** A beat of a face that differs between the two sides. */
  export interface ISided extends IBeat, IAccompaniment {
    /** The weights of each side. */
    readonly shape: IFacialSided;

    /** The leading side, the person's own. */
    readonly side: AutoMovieHumanSide;

    /** A part that comes after the rest, led by the same side. */
    readonly follow?: ITrail & {
      /** The weights of each side of it. */
      readonly shape: IFacialSided;
    };
  }

  /** A beat that states its target. */
  export type IAimed = IShaped & { readonly gaze: IAutoMovieMotionFrameTarget };

  /**
   * Show a face this library has no name for, on the same envelope and with the same
   * accompaniment as the named ones.
   *
   * @param props The name of the play, the weights of the face, alike on both sides or led by
   *   one, and the times.
   */
  export function show(
    props: (IShaped | ISided) & { readonly name: string },
  ): IAutoMovieMotionHumanPlay {
    return "shape" in props
      ? sidedBeat(props.name, props)
      : beat(props.name, props);
  }

  /** A smile that reaches the eyes, a polite one, an open grin or a faint one. */
  export function joy(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("joy", props);
  }

  /** A one-sided smile with closed lips. */
  export function smirk(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("smirk", props);
  }

  /** Oblique grief brows, a falling mouth and a lowered gaze. */
  export function sadness(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("sadness", props);
  }

  /** Drawn brows, narrowed eyes and a tense mouth. */
  export function anger(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("anger", props);
  }

  /** The chin down and the eyes up on a target without looking away. */
  export function glare(props: IAimed): IAutoMovieMotionHumanPlay {
    return beat("glare", props);
  }

  /** Wide eyes, knitted brows and lips stretched sideways. */
  export function fear(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("fear", props);
  }

  /** A fast rise of the brows and a dropped jaw that does not last. */
  export function surprise(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("surprise", props);
  }

  /** A wrinkled nose and a raised upper lip, turned a little away. */
  export function disgust(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("disgust", props);
  }

  /** One corner of the mouth tightened and the chin a little up. */
  export function contempt(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("contempt", props);
  }

  /** Uneven brows and a tilted head. The side is that of the drawn brow. */
  export function confusion(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("confusion", props);
  }

  /** A steady, narrowed look for work that needs it. */
  export function concentration(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("concentration", props);
  }

  /** One brow up and the other down. The side is that of the raised brow. */
  export function skepticism(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("skepticism", props);
  }

  /** Soft wide eyes, parted lips and a lifted chin. */
  export function awe(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("awe", props);
  }

  /** Eyes squeezed shut, cheeks up and nose wrinkled. */
  export function painWince(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("painWince", props);
  }

  /** Low lids, a slack jaw and a sinking head. */
  export function exhaustion(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("exhaustion", props);
  }

  /** Lids half closed with a drifting look, disengaged. */
  export function boredom(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("boredom", props);
  }

  /** A held-back smile and a look down to the side. The side is where the eyes go. */
  export function embarrassment(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("embarrassment", props);
  }

  /** Narrowed eyes with raised cheeks. */
  export function squint(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("squint", props);
  }

  /** Eyes opened wide with raised brows. */
  export function wideEyed(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("wideEyed", props);
  }

  /** Nostrils flared and jaw set, with an inhale. */
  export function nostrilFlare(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("nostrilFlare", props);
  }

  /** A sulk with the lips pushed out and the inner brows raised. */
  export function pout(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("pout", props);
  }

  /** The tongue shown, playfully. */
  export function tongueOut(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("tongueOut", props);
  }

  /** The parameters of {@link relief}. */
  export interface IRelief extends IBeat {
    /** The face of the tension that goes, worn on the breath in. */
    readonly tension: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Degrees the chest fills and the shoulders rise on that breath. */
    readonly fill: { readonly chest: number; readonly shoulders: number };

    /** Seconds of the long breath out. */
    readonly exhale: number;

    /** Seconds at its beginning in which the eyes close. */
    readonly close: number;

    /** The face of the breath out. */
    readonly release: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Seconds in which the eyes open again and the smile comes. */
    readonly open: number;

    /** The face that follows it. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** A hand to the breastbone or across the brow once the eyes are open; none when absent. */
    readonly hand?: IGesture;
  }

  /**
   * Let tension go: a breath fills the lifted chest, the eyes close as it runs
   * out and the shoulders sink back, and a soft smile opens with the eyes.
   *
   * The breath starts to go at `exhale`, the eyes are shut from `out`, open from
   * `peak` and are open at `opened`.
   */
  export function relief(props: IRelief): IAutoMovieMotionHumanPlay {
    const { intensity, rise, fill, exhale, close, open, hold, leave, hand, manner } = props;
    const breath = {
      type: "split",
      of: exhale,
      lead: close,
      exact: true,
    } as const;
    return stagedPlay(
      "relief",
      [
        { name: "rise", length: rise },
        { name: "exhale", length: { ...breath, take: "lead" } },
        { name: "out", length: { ...breath, take: "rest" } },
        { name: "peak", length: open },
        { name: "opened", length: hold },
        ...gesturePhases(hand),
        { name: "leave", length: leave },
      ],
      [
        faceEnvelope(
          facialRecipe("reliefTension", props.tension),
          intensity,
          "start",
          "exhale",
          "exhale",
          "out",
        ),
        faceEnvelope(
          facialRecipe("reliefBreath", props.release),
          intensity,
          "exhale",
          "out",
          "peak",
          "opened",
        ),
        faceEnvelope(
          facialRecipe("reliefSmile", props.channels),
          intensity,
          "peak",
          "opened",
          "leave",
          "end",
        ),
        AutoMovieMotionHumanPose.add<string>({
          angles: {
            chest: [-fill.chest, 0, 0],
            leftShoulder: [0, fill.shoulders, 0],
            rightShoulder: [0, fill.shoulders, 0],
          },
          start: "start",
          end: "peak",
          rise: { start: "start", end: "exhale" },
          fall: { start: "exhale", end: "peak" },
        }),
        ...gestureParts(hand, "leave"),
      ],
      manner,
      freeHands(hand),
    );
  }

  /** The parameters of {@link tearfulTremble}. */
  export interface ITearful extends Omit<IBeat, "hold"> {
    /** The grief that stays on the face, at full intensity. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Blinks after the tremors. */
    readonly blink?: IBlinkTrain;

    /** The face of the tremor at its strongest. */
    readonly quiver: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /**
     * The tremors in order, at least one: the seconds each lasts and the share
     * of the quiver it reaches, from 0 to 1. Uneven ones tremble; even ones beat.
     */
    readonly tremors: readonly [ITremor, ...ITremor[]];

    /** Seconds of one swallow key; absent, no swallow. */
    readonly swallow?: number;
  }

  /** One extreme of a tremor. */
  export interface ITremor {
    /** Seconds to the next one. */
    readonly seconds: number;

    /**
     * The share of the quiver shown at it.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;
  }

  /**
   * Hold back tears: the chin and lower lip quiver through the stated tremors,
   * the lids blink as stated and a swallow catches in the throat.
   *
   * The n-th tremor is reached at `quiver` with its number.
   */
  export function tearfulTremble(props: ITearful): IAutoMovieMotionHumanPlay {
    const { tremors, rise, leave, intensity, swallow, manner } = props;
    const quiver = shown(facialRecipe("quiver", props.quiver), intensity);
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "rise", length: rise },
    ];
    const keys: IAutoMovieMotionHumanExpressionKey<string>[] = [
      { time: "start", target: quiver, weight: 0 },
    ];
    for (const [index, tremor] of tremors.entries()) {
      const time = `quiver${index + 1}`;
      phases.push({ name: time, length: tremor.seconds });
      keys.push({ time, target: quiver, weight: tremor.share });
    }
    const extras: IAutoMovieMotionHumanOperand<string>[] = [];
    const after = swallow === undefined ? "leave" : "gulp0";
    if (props.blink !== undefined) {
      const { count, gap, ...stroke } = props.blink;
      const train = blinkOperations(
        "blink",
        stroke,
        CLOSED_LIDS,
        count,
        gap,
        after,
      );
      phases.push(...train.phases);
      keys.push({ time: "blink1Close", target: quiver, weight: 0 });
      extras.push(train.part);
    } else keys.push({ time: after, target: quiver, weight: 0 });
    if (swallow !== undefined) {
      const times = ["gulp0", "gulp1", "gulp2", "gulp3", "leave"] as const;
      phases.push(
        ...times.slice(0, -1).map((name) => ({ name, length: swallow })),
      );
      extras.push(
        ...AutoMovieMotionHumanFaceAct.oralHabit<string>({ kind: "gulp", times, intensity }),
      );
    }
    phases.push({ name: "leave", length: leave });
    return stagedPlay(
      "tearfulTremble",
      phases,
      [
        faceEnvelope(
          facialRecipe("tearful", props.channels),
          intensity,
          "start",
          "quiver1",
          "leave",
          "end",
        ),
        AutoMovieMotionHumanFaceExpression.expression({
          priority: "micro",
          face: { type: "keys", keys },
        }),
        ...extras,
      ],
      manner,
    );
  }

  /** The parameters of {@link eyeRoll}. */
  export interface IEyeRoll extends IAutoMovieMotionHumanTemplateParams {
    /** The way the eyes travel over the top. */
    readonly direction: "leftToRight" | "rightToLeft";

    /** The eyes at one side, led by the side they are turned to. */
    readonly aside: IFacialSided;

    /** The face with the eyes at the top. */
    readonly top: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /**
     * The share of the roll that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds from one of the four stations to the next. */
    readonly step: number;

    /** Degrees the head tilts against the roll. */
    readonly counterTilt: number;
  }

  /** Roll the eyes up and over, with the brows lifting at the top. */
  export function eyeRoll(props: IEyeRoll): IAutoMovieMotionHumanPlay {
    const { direction, intensity, step, counterTilt, manner } = props;
    const first: AutoMovieHumanSide = direction === "leftToRight"
      ? "left"
      : "right";
    const last: AutoMovieHumanSide = direction === "leftToRight"
      ? "right"
      : "left";
    const gaze = (side: AutoMovieHumanSide): IAutoMovieExpressionRecipe =>
      sidedRecipe(`eyeRoll-${side}`, side, props.aside);
    const top = facialRecipe("eyeRollTop", props.top);
    return stagedPlay(
      "eyeRoll",
      [
        { name: "toSide", length: step },
        { name: "toTop", length: step },
        { name: "over", length: step },
        { name: "home", length: step },
      ],
      [
        AutoMovieMotionHumanFaceExpression.expression({
          face: {
            type: "keys",
            keys: [
              { time: "start", target: gaze(first), weight: 0 },
              { time: "toTop", target: gaze(first), weight: intensity },
              { time: "over", target: top, weight: intensity },
              { time: "home", target: gaze(last), weight: intensity },
              { time: "end", target: gaze(last), weight: 0 },
            ],
          },
        }),
        AutoMovieMotionHumanLook.tilt<string>({
          start: "start",
          end: "end",
          rise: { start: "start", end: "over" },
          fall: { start: "over", end: "end" },
          roll: counterTilt,
          toward: first,
        }),
      ],
      manner,
    );
  }

  /** The parameters of {@link gulp}. */
  export interface IGulp extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The share of the swallow that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds from one of the five keys of the swallow to the next. */
    readonly step: number;

    /** A dart of the eyes during it; none when absent. */
    readonly dart?: {
      /** The side the eyes go to, the person's own. */
      readonly side: AutoMovieHumanSide;

      /** The eyes there, led by that side. */
      readonly shape: IFacialSided;
    };
  }

  /** A nervous swallow with its small dip of the head. */
  export function gulp(props: IGulp): IAutoMovieMotionHumanPlay {
    const { intensity, step, dart, manner } = props;
    const times = ["gulp0", "gulp1", "gulp2", "gulp3", "end"] as const;
    return stagedPlay("gulp", times.slice(0, -1).map((name) => ({ name, length: step })), [
      ...AutoMovieMotionHumanFaceAct.oralHabit<string>({ kind: "gulp", times, intensity }),
      ...(dart === undefined ? [] : [faceEnvelope(
        sidedRecipe("dart", dart.side, dart.shape), intensity, "gulp0", "gulp1", "gulp3", "end",
      )]),
    ], manner);
  }

  function beat(name: string, props: IShaped): IAutoMovieMotionHumanPlay {
    return compose(
      name,
      props,
      facialRecipe(name, props.channels),
      props.follow,
      props.follow && facialRecipe(`${name}Follow`, props.follow.channels),
    );
  }

  function sidedBeat(name: string, props: ISided): IAutoMovieMotionHumanPlay {
    return compose(
      name,
      props,
      sidedRecipe(name, props.side, props.shape),
      props.follow,
      props.follow && sidedRecipe(`${name}Follow`, props.side, props.follow.shape),
    );
  }

  /** Show a recipe at a share of its weights. */
  function shown(
    recipe: IAutoMovieExpressionRecipe,
    intensity: number,
  ): IAutoMovieExpressionRecipe {
    return {
      name: recipe.name,
      bases: [{ type: "recipe", recipe, weight: intensity }],
      channels: {},
    };
  }

  /** The way of a hand to its place and its stay there. */
  function gesturePhases(
    hand: IGesture | undefined,
  ): IAutoMovieMotionHumanPhases.IPhase[] {
    return hand === undefined
      ? []
      : [
          { name: "reach", length: hand.reach },
          { name: "reached", length: hand.stay },
        ];
  }

  /** The reach over {@link gesturePhases}, let go at the instant after them. */
  function gestureParts(
    hand: IGesture | undefined, after: string,
  ): IAutoMovieMotionHumanOperand<string>[] {
    if (hand === undefined) return [];
    const { side, region } = hand;
    if (hand.contact !== "rub")
      return [AutoMovieMotionHumanReach.face<string>({ side, region, contact: hand.contact, start: "reached", end: after })];
    const at = (share: number): IAutoMovieMotionHumanEffectorGoal => ({
      effector: { type: "hand", side, surface: "palm" },
      target: skinPlace(region, { left: { shares: { handBreadth: share } } }),
      align: "contact", track: "live",
      // The flat palm may turn on the skin it lies on.
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
    });
    // The palm covers the place at both ends. It starts on the side of its own arm.
    const own: number = side === "left" ? 0.25 : -0.25;
    return [
      AutoMovieMotionHumanReach.arm<string>({
        side,
        back: "end",
        stages: [
          { type: "goal", start: "reached", goal: at(own) },
          {
            type: "stroke",
            start: "reached",
            end: after,
            count: hand.count,
            stroke: { type: "between", from: at(own), to: at(-own) },
          },
        ],
      }),
    ];
  }

  function freeHands(
    hand: IGesture | undefined,
  ): readonly AutoMovieHumanSide[] {
    return hand === undefined ? [] : [hand.side];
  }

  function compose(
    name: string,
    props: IBeat & IAccompaniment,
    target: IAutoMovieExpressionRecipe,
    trail: ITrail | undefined,
    follower: IAutoMovieExpressionRecipe | undefined,
  ): IAutoMovieMotionHumanPlay {
    const {
      intensity, rise, hold, leave, manner, head, chest, shoulders, nod, glances, blink, puff, hand, gaze,
    } = props;
    const operations: IAutoMovieMotionHumanOperand<string>[] = [];
    // What happens during the hold, in order; the hold is cut in half around it.
    const middle: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const afterPuff = hand === undefined ? "settle" : "reach";
    const afterBlink = puff === undefined ? afterPuff : "puff";
    const afterGlances = blink === undefined ? afterBlink : "blink1Close";
    if (glances !== undefined)
      for (const [index, glance] of glances.entries()) {
        middle.push({ name: `glance${index + 1}`, length: glance.seconds });
        operations.push(
          AutoMovieMotionHumanLook.at<string>({
            target: glance.target,
            recruit: glance.recruit,
            start: `glance${index + 1}`,
            end: index + 1 < glances.length
              ? `glance${index + 2}`
              : afterGlances,
          }),
        );
      }
    if (blink !== undefined) {
      const { count, gap, ...stroke } = blink;
      const train = blinkOperations(
        "blink",
        stroke,
        CLOSED_LIDS,
        count,
        gap,
        afterBlink,
      );
      middle.push(...train.phases);
      operations.push(train.part);
    }
    if (puff !== undefined) {
      const after = afterPuff;
      middle.push(
        { name: "puff", length: puff.fill },
        { name: "puffed", length: puff.keep },
        { name: "burst", length: puff.burst },
        { name: "burstOut", length: puff.settle },
      );
      operations.push(
        ...AutoMovieMotionHumanFaceAct.oralHabit<string>({
          kind: "cheekPuff", times: ["puff", "puffed", "burst", "burstOut", after], intensity,
        }),
        AutoMovieMotionHumanPose.add<string>({
          angles: { chest: [-puff.chest, 0, 0] }, start: "puff", end: after,
          rise: { start: "puff", end: "puffed" }, fall: { start: "burst", end: after },
        }),
      );
    }
    middle.push(...gesturePhases(hand));
    operations.push(...gestureParts(hand, "settle"));

    const opened = trail === undefined ? "peak" : "full";
    const gone = trail === undefined ? "end" : "gone";
    const half = { type: "part", of: hold, share: 0.5 } as const;
    const lead = trail === undefined
      ? undefined
      : { type: "split", of: rise, lead: trail.lag, exact: true } as const;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      ...(lead === undefined || trail === undefined ? [{ name: "rise", length: rise }] : [
        { name: "rise", length: { ...lead, take: "lead" as const } },
        { name: "trail", length: { ...lead, take: "rest" as const } },
        { name: "peak", length: trail.lag },
      ]),
      ...(middle.length === 0 ? [{ name: opened, length: hold }] : [
        { name: opened, length: half }, ...middle, { name: "settle", length: half },
      ]),
      { name: "leave", length: leave },
      ...(trail === undefined ? [] : [{ name: "gone", length: trail.linger }]),
    ];

    operations.push(
      faceEnvelope(target, intensity, "start", "peak", "leave", gone),
    );
    if (follower !== undefined)
      operations.push(faceEnvelope(follower, intensity, "trail", "full", "leave", "end"));
    const held = {
      start: "start",
      end: gone,
      rise: { start: "start", end: "peak" },
      fall: { start: "leave", end: gone },
    };
    const joints = {
      ...(head?.pitch === undefined ? {} : { head: [head.pitch, 0, 0] as const }),
      ...(chest === undefined ? {} : { chest: [chest, 0, 0] as const }),
      ...(shoulders === undefined ? {} : {
        leftShoulder: [0, shoulders, 0] as const,
        rightShoulder: [0, shoulders, 0] as const,
      }),
    };
    if (Object.keys(joints).length > 0)
      operations.push(AutoMovieMotionHumanPose.add<string>({ angles: joints, ...held }));
    if (head?.crane !== undefined)
      operations.push(AutoMovieMotionHumanPose.add<string>({
        angles: { neck: [head.crane, 0, 0], head: [-head.crane, 0, 0] }, ...held,
      }));
    if (head?.turn !== undefined)
      operations.push(AutoMovieMotionHumanLook.tilt<string>({ ...head.turn, ...held }));
    if (nod !== undefined)
      operations.push(AutoMovieMotionHumanPose.add<string>({
        angles: { head: [nod.degrees, 0, 0] }, start: "peak", end: "leave",
        repeat: { count: nod.count },
      }));
    if (gaze !== undefined)
      operations.push(AutoMovieMotionHumanLook.at<string>({
        target: gaze, start: "start", end: gone, recruit: "eyes", fall: { start: "leave", end: gone },
      }));
    return stagedPlay(name, phases, operations, manner, freeHands(hand));
  }

  /** The smiles. The numbers are authored choices. */
  export const JOY = {
    /** Eyes crinkle with the mouth. */
    genuine: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.65,
      channels: EMOTION_FACES.smile.lead,
      follow: { lag: 0.04, linger: 0.1, channels: EMOTION_FACES.smile.follow },
    },
    /** The mouth alone, for form's sake. */
    polite: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.5,
      channels: {
        mouthSmileLeft: 0.55, mouthSmileRight: 0.55, mouthClose: 0.4,
        cheekSquintLeft: 0.05, cheekSquintRight: 0.05,
      },
    },
    /** Open and radiant, with the chin lifted. */
    grin: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.7,
      channels: EMOTION_FACES.grin.lead,
      follow: { lag: 0.04, linger: 0.12, channels: EMOTION_FACES.grin.follow },
      head: { pitch: -4 },
      chest: -2,
    },
    /** A faint closed smile for attentive listening. */
    warmSubtle: {
      intensity: 0.75, rise: 0.4, hold: 1.5, leave: 0.8,
      channels: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4, mouthClose: 0.2 },
      follow: {
        lag: 0.06, linger: 0.12,
        channels: {
          cheekSquintLeft: 0.3, cheekSquintRight: 0.3, eyeSquintLeft: 0.2, eyeSquintRight: 0.2,
        },
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** One-sided smiles; the side is the scene's. Authored choices. */
  export const SMIRK = {
    /** Amused at the other. */
    playful: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeWide: 0.15 },
        central: { mouthClose: 0.5 },
      },
    },
    /** Pleased with oneself. */
    smug: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeSquint: 0.15 },
        central: { mouthClose: 0.5 },
      },
      head: { pitch: -4 },
    },
    /** Knowing and dry. */
    wry: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeSquint: 0.15 },
        central: { mouthClose: 0.5 },
      },
    },
  } as const satisfies Record<string, Omit<ISided, "side">>;

  /** Grief from faint to deep. Authored choices. */
  export const SADNESS = {
    /** Quietly low. */
    melancholy: {
      intensity: 0.7, rise: 0.55, hold: 2, leave: 0.85,
      channels: {
        browInnerUpLeft: 0.75, browInnerUpRight: 0.75, browDownLeft: 0.25, browDownRight: 0.25,
        mouthFrownLeft: 0.65, mouthFrownRight: 0.65, mouthLowerDownLeft: 0.15, mouthLowerDownRight: 0.15,
        chinDimple: 0.45, eyeDroopLeft: 0.3, eyeDroopRight: 0.3, eyeLookDownLeft: 0.4, eyeLookDownRight: 0.4,
      },
      head: { pitch: 6 },
    },
    /** Defeated, the head hanging. */
    dejected: {
      intensity: 0.7, rise: 0.65, hold: 2, leave: 1,
      channels: EMOTION_FACES.dejected.lead,
      head: { pitch: 10 },
      chest: 3,
      blink: { count: 1, gap: 0, close: 0.18, dwell: 0.3, open: 0.26 },
    },
    /** Fresh loss. */
    grief: {
      intensity: 0.85, rise: 0.7, hold: 2, leave: 1,
      channels: {
        browInnerUpLeft: 0.9, browInnerUpRight: 0.9, browDownLeft: 0.25, browDownRight: 0.25,
        mouthFrownLeft: 0.65, mouthFrownRight: 0.65, mouthLowerDownLeft: 0.3, mouthLowerDownRight: 0.3,
        chinDimple: 0.45, mouthShrugLower: 0.45, eyeSquintLeft: 0.4, eyeSquintRight: 0.4, jawOpen: 0.1,
        eyeLookDownLeft: 0.5, eyeLookDownRight: 0.5,
      },
      head: { pitch: 10 },
      chest: 4,
      blink: { count: 1, gap: 0, close: 0.18, dwell: 0.35, open: 0.26 },
    },
  } as const satisfies Record<string, IShaped>;

  /** Anger from held to bared. Authored choices. */
  export const ANGER = {
    /** Lips pressed and jaw set. */
    simmering: {
      intensity: 0.8, rise: 0.3, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        mouthPressLeft: 0.65, mouthPressRight: 0.65, neckTensionLeft: 0.4, neckTensionRight: 0.4,
      },
      head: { pitch: 5 },
    },
    /** Flared and staring. */
    fierce: {
      intensity: 0.8, rise: 0.22, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        eyeWideLeft: 0.3, eyeWideRight: 0.3, nostrilDilateLeft: 0.55, nostrilDilateRight: 0.55,
        mouthPressLeft: 0.65, mouthPressRight: 0.65, neckTensionLeft: 0.5, neckTensionRight: 0.5,
      },
      head: { pitch: 6 },
    },
    /** Teeth bared. */
    snarl: {
      intensity: 0.8, rise: 0.18, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        nostrilDilateLeft: 0.55, nostrilDilateRight: 0.55, mouthUpperUpLeft: 0.65, mouthUpperUpRight: 0.65,
        mouthLowerDownLeft: 0.5, mouthLowerDownRight: 0.5, jawOpen: 0.25,
        neckTensionLeft: 0.6, neckTensionRight: 0.6,
      },
      head: { pitch: 8, crane: 4 },
      shoulders: 4,
    },
  } as const satisfies Record<string, IShaped>;

  /** A locked stare; the target is the scene's. Authored choices. */
  export const GLARE = {
    intensity: 0.75,
    rise: 0.25,
    hold: 2.5,
    leave: 0.4,
    channels: EMOTION_FACES.stern.lead,
    head: { pitch: 10 },
  } as const satisfies Omit<IShaped, "gaze">;

  /** Alarm from unease to terror. Authored choices. */
  export const FEAR = {
    /** Wary. */
    uneasy: {
      intensity: 0.8, rise: 0.2, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 0.5, eyeWideLeft: 0.4, eyeWideRight: 0.4, mouthStretchLeft: 0.35, mouthStretchRight: 0.35,
      },
    },
    /** Afraid. */
    frightened: {
      intensity: 0.8, rise: 0.15, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 0.85, browOuterUpLeft: 0.55, browOuterUpRight: 0.55, browDownLeft: 0.35, browDownRight: 0.35,
        eyeWideLeft: 0.85, eyeWideRight: 0.85, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
        mouthStretchLeft: 0.75, mouthStretchRight: 0.75, jawOpen: 0.4,
        neckTensionLeft: 0.5, neckTensionRight: 0.5,
      },
      head: { crane: -4 },
      chest: -3,
      shoulders: 5,
    },
    /** Overcome. */
    terror: {
      intensity: 0.8, rise: 0.12, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 1, browOuterUpLeft: 0.7, browOuterUpRight: 0.7, browDownLeft: 0.35, browDownRight: 0.35,
        eyeWideLeft: 1, eyeWideRight: 1, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
        mouthStretchLeft: 0.9, mouthStretchRight: 0.9, jawOpen: 0.55,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
      head: { crane: -6 },
      chest: -5,
      shoulders: 8,
    },
  } as const satisfies Record<string, IShaped>;

  /** Surprise, which does not last. Authored choices. */
  export const SURPRISE = {
    /** Raised brows. */
    mild: {
      intensity: 0.8, rise: 0.15, hold: 0.45, leave: 0.35,
      channels: {
        browInnerUp: 0.55, browOuterUpLeft: 0.55, browOuterUpRight: 0.55, eyeWideLeft: 0.5,
        eyeWideRight: 0.5, jawOpen: 0.25,
      },
    },
    /** A start. */
    startled: {
      intensity: 0.8, rise: 0.12, hold: 0.45, leave: 0.35,
      channels: EMOTION_FACES.startled.lead,
      head: { pitch: -4 },
      chest: -3,
      shoulders: 3,
    },
    /** Frozen. */
    stunned: {
      intensity: 0.8, rise: 0.1, hold: 0.6, leave: 0.35,
      channels: {
        browInnerUp: 0.85, browOuterUpLeft: 0.85, browOuterUpRight: 0.85, eyeWideLeft: 0.85,
        eyeWideRight: 0.85, jawOpen: 0.65,
      },
      head: { pitch: -5 },
      chest: -3,
    },
  } as const satisfies Record<string, IShaped>;

  /** Aversion from distaste to revulsion. Authored choices. */
  export const DISGUST = {
    /** A wrinkle of the nose. */
    distaste: {
      intensity: 0.75, rise: 0.25, hold: 1.2, leave: 0.4,
      channels: {
        noseSneerLeft: 0.5, noseSneerRight: 0.5, mouthUpperUpLeft: 0.35, mouthUpperUpRight: 0.35,
      },
    },
    /** Put off. */
    disgust: {
      intensity: 0.75, rise: 0.2, hold: 1.2, leave: 0.4,
      channels: EMOTION_FACES.disgusted.lead,
      head: { pitch: -3 },
    },
    /** Sickened. */
    revulsion: {
      intensity: 0.75, rise: 0.18, hold: 1.2, leave: 0.4,
      channels: {
        noseSneerLeft: 0.9, noseSneerRight: 0.9, mouthUpperUpLeft: 0.75, mouthUpperUpRight: 0.75,
        nasolabialDeepenLeft: 0.7, nasolabialDeepenRight: 0.7, eyeSquintLeft: 0.6, eyeSquintRight: 0.6,
        browDownLeft: 0.5, browDownRight: 0.5, mouthFrownLeft: 0.4, mouthFrownRight: 0.4,
        tongueOut: 0.2, jawOpen: 0.1,
      },
      head: { pitch: -4, crane: -5 },
    },
  } as const satisfies Record<string, IShaped>;

  /** The turn away that a recoil adds to a disgusted head; state its `toward`. Authored choice. */
  export const DISGUST_RECOIL = {
    roll: 0,
    yaw: 12,
  } as const satisfies Omit<IHeadTurn, "toward">;

  /** Scorn on one side; the side is the scene's. Authored choices. */
  export const CONTEMPT = {
    intensity: 0.7,
    rise: 0.25,
    hold: 1.4,
    leave: 0.4,
    shape: {
      leading: {
        mouthDimple: 0.7,
        mouthSmile: 0.35,
        noseSneer: 0.25,
        eyeDroop: 0.3,
      },
      following: { eyeDroop: 0.3 },
      central: {},
    },
    head: { pitch: -5 },
  } as const satisfies Omit<ISided, "side">;

  /** A puzzled face; the side and the tilt are the scene's. Authored choices. */
  export const CONFUSION = {
    intensity: 0.7,
    rise: 0.3,
    hold: 1.5,
    leave: 0.4,
    shape: {
      leading: { browDown: 0.55, eyeSquint: 0.35 },
      following: { browOuterUp: 0.25, browInnerUp: 0.4, eyeSquint: 0.35 },
      central: { jawOpen: 0.12, mouthPucker: 0.15 },
    },
  } as const satisfies Omit<ISided, "side">;

  /** The tilt of the head that goes with {@link CONFUSION}; state its `toward`. Authored choice. */
  export const CONFUSION_TILT = {
    roll: 10,
    yaw: 0,
  } as const satisfies Omit<IHeadTurn, "toward">;

  /** Effort from calm to strained. Authored choices. */
  export const CONCENTRATION = {
    /** Steady work. */
    calm: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.4, browDownRight: 0.4, eyeSquintLeft: 0.3, eyeSquintRight: 0.3,
        mouthPressLeft: 0.25, mouthPressRight: 0.25,
      },
    },
    /** Hard thought. */
    intense: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.55, browDownRight: 0.55, eyeSquintLeft: 0.4, eyeSquintRight: 0.4,
        mouthPressLeft: 0.35, mouthPressRight: 0.35,
      },
    },
    /** The tongue out at a corner. */
    strained: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.55, browDownRight: 0.55, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        tongueOut: 0.1, tongueTipLeft: 0.3, mouthPressLeft: 0.3, mouthPressRight: 0.3,
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** Doubt with one raised brow; the side is the scene's. Authored choices. */
  export const SKEPTICISM = {
    intensity: 0.75,
    rise: 0.35,
    hold: 1.6,
    leave: 0.4,
    shape: {
      leading: {
        browOuterUp: 0.8,
        browInnerUp: 0.35,
        mouthDimple: 0.3,
        mouthPress: 0.35,
        eyeLookOut: 0.25,
      },
      following: {
        browDown: 0.45,
        eyeSquint: 0.4,
        mouthPress: 0.35,
        eyeLookIn: 0.25,
      },
      central: { chinDimple: 0.25 },
    },
    head: { pitch: 3, crane: -3 },
  } as const satisfies Omit<ISided, "side">;

  /** Wonder, slower and softer than surprise. Authored choices. */
  export const AWE = {
    intensity: 0.7,
    rise: 0.8,
    hold: 2.5,
    leave: 0.8,
    channels: {
      browInnerUp: 0.45,
      browOuterUpLeft: 0.35,
      browOuterUpRight: 0.35,
      eyeWideLeft: 0.45,
      eyeWideRight: 0.45,
      jawOpen: 0.25,
      mouthSmileLeft: 0.15,
      mouthSmileRight: 0.15,
    },
    head: { pitch: -8 },
    chest: -3,
  } as const satisfies IShaped;

  /**
   * A squeeze of pain, sharp, held or gritted, with the breath hissed in or
   * the chest drawn over the ache. Authored choices.
   */
  export const PAIN_WINCE = {
    /** A sudden stab. */
    sharpWince: {
      intensity: 0.85, rise: 0.12, hold: 0.6, leave: 0.35,
      channels: {
        eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9, eyeSquintLeft: 0.9, eyeSquintRight: 0.9,
        cheekSquintLeft: 0.85, cheekSquintRight: 0.85, browDownLeft: 0.8, browDownRight: 0.8,
        noseSneerLeft: 0.65, noseSneerRight: 0.65, mouthUpperUpLeft: 0.55, mouthUpperUpRight: 0.55,
        mouthStretchLeft: 0.65, mouthStretchRight: 0.65, jawOpen: 0.3,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
      head: { pitch: 4 },
      chest: -3,
      shoulders: 5,
    },
    /** A long ache. */
    sustainedAche: {
      intensity: 0.85, rise: 0.3, hold: 2, leave: 0.5,
      channels: {
        eyeBlinkLeft: 0.5, eyeBlinkRight: 0.5, eyeSquintLeft: 0.7, eyeSquintRight: 0.7,
        browInnerUp: 0.5, browDownLeft: 0.5, browDownRight: 0.5, mouthFrownLeft: 0.45, mouthFrownRight: 0.45,
        jawOpen: 0.2,
      },
      head: { pitch: 5 },
      chest: 4,
    },
    /** Teeth gritted. */
    gritTeeth: {
      intensity: 0.85, rise: 0.15, hold: 1.2, leave: 0.4,
      channels: {
        eyeSquintLeft: 0.8, eyeSquintRight: 0.8, browDownLeft: 0.8, browDownRight: 0.8,
        mouthPressLeft: 0.7, mouthPressRight: 0.7, mouthStretchLeft: 0.5, mouthStretchRight: 0.5,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
      head: { pitch: 3 },
      chest: -3,
      shoulders: 3,
    },
  } as const satisfies Record<string, IShaped>;

  /** The turn of the head away from a pain; state its `toward`. Authored choice. */
  export const WINCE_TURN = {
    roll: 3,
    yaw: 10,
  } as const satisfies Omit<IHeadTurn, "toward">;

  /** Weariness. Authored choices; a nod is what a nodding-off adds. */
  export const EXHAUSTION = {
    intensity: 0.75,
    rise: 0.8,
    hold: 3,
    leave: 0.8,
    channels: {
      eyeDroopLeft: 0.6,
      eyeDroopRight: 0.6,
      jawOpen: 0.12,
      mouthFrownLeft: 0.2,
      mouthFrownRight: 0.2,
    },
    head: { pitch: 6 },
    chest: 4,
    blink: { count: 1, gap: 0, close: 0.18, dwell: 0.35, open: 0.26 },
  } as const satisfies IShaped;

  /** Dips of the head of a person nodding off. Authored choice. */
  export const MICRO_NOD = { degrees: 7, count: 2 } as const;

  /** A smile the lips hold back once the eyes have gone down and aside. Authored choices. */
  export const EMBARRASSMENT = {
    intensity: 0.7,
    rise: 0.5,
    hold: 1.8,
    leave: 0.5,
    shape: {
      leading: { eyeLookDown: 0.6, eyeLookOut: 0.5 },
      following: { eyeLookDown: 0.6, eyeLookIn: 0.5 },
      central: {},
    },
    follow: {
      lag: 0.2,
      linger: 0.2,
      shape: {
        leading: { mouthSmile: 0.45, mouthPress: 0.5 },
        following: { mouthSmile: 0.4, mouthPress: 0.5 },
        central: {},
      },
    },
    head: { pitch: 10 },
    blink: { count: 2, gap: 0.22, close: 0.075, dwell: 0.02, open: 0.155 },
  } as const satisfies Omit<ISided, "side">;

  /** The turn of an embarrassed head; state its `toward`. Authored choice. */
  export const EMBARRASSMENT_TURN = {
    roll: 3,
    yaw: 12,
  } as const satisfies Omit<IHeadTurn, "toward">;

  /** Hands that go with a beat; the side is the scene's. The seconds are authored choices. */
  export const GESTURES = {
    /** The palm rubbed over the back of the neck, abashed. */
    nape: { region: "nape", contact: "rub", count: 2, reach: 0.9, stay: 1.2 },

    /** The palm on the breastbone, a load off it. */
    chestRest: { region: "sternum", contact: "cover", reach: 0.8, stay: 1.2 },

    /** The palm drawn across the brow. */
    browWipe: { region: "forehead", contact: "wipe", reach: 0.9, stay: 0.9 },
  } as const satisfies Record<string, DistributedOmit<IGesture, "side">>;

  /** Waiting without interest; the side is where the eyes drift. Authored choices. */
  export const BOREDOM = {
    intensity: 0.7,
    rise: 0.8,
    hold: 3,
    leave: 0.8,
    shape: {
      leading: {
        eyeDroop: EMOTION_FACES.bored.lead.eyeDroopLeft,
        mouthFrown: EMOTION_FACES.bored.lead.mouthFrownLeft,
        eyeLookOut: 0.3,
      },
      following: {
        eyeDroop: EMOTION_FACES.bored.lead.eyeDroopRight,
        mouthFrown: EMOTION_FACES.bored.lead.mouthFrownRight,
        eyeLookIn: 0.3,
      },
      central: { mouthShrugLower: EMOTION_FACES.bored.lead.mouthShrugLower },
    },
    blink: { count: 1, gap: 0, close: 0.18, dwell: 0.25, open: 0.26 },
    chest: 3,
  } as const satisfies Omit<ISided, "side">;

  /** A bored puff of the cheeks. Authored choices. */
  export const PUFF = {
    fill: 0.5,
    keep: 0.3,
    burst: 0.15,
    settle: 0.4,
    chest: 4,
  } as const satisfies IPuff;

  /** Held tension, the breath that lets it out and the soft smile after it. Authored choices. */
  export const RELIEF = {
    intensity: 0.75,
    rise: 0.6,
    exhale: 1.1,
    close: 0.25,
    open: 0.35,
    hold: 1.2,
    leave: 0.6,
    tension: { browInnerUp: 0.4, mouthPressLeft: 0.35, mouthPressRight: 0.35 },
    fill: { chest: 4, shoulders: 5 },
    release: {
      eyeBlinkLeft: 0.9,
      eyeBlinkRight: 0.9,
      jawOpen: 0.15,
      mouthFunnel: 0.25,
    },
    channels: {
      mouthSmileLeft: 0.35,
      mouthSmileRight: 0.35,
      cheekSquintLeft: 0.25,
      cheekSquintRight: 0.25,
    },
  } as const satisfies IRelief;

  /** Restrained tears with an uneven tremor. Authored choices. */
  export const TEARFUL_TREMBLE = {
    intensity: 0.8,
    rise: 0.6,
    leave: 0.6,
    channels: {
      browInnerUp: 0.8,
      eyeSquintLeft: 0.45,
      eyeSquintRight: 0.45,
      eyeLookUpLeft: 0.25,
      eyeLookUpRight: 0.25,
    },
    quiver: {
      chinDimple: 0.4,
      mouthShrugLower: 0.35,
      mouthLowerDownLeft: 0.25,
      mouthLowerDownRight: 0.25,
    },
    tremors: [
      { seconds: 0.07, share: 0.75 },
      { seconds: 0.06, share: 0.35 },
      { seconds: 0.08, share: 0.9 },
      { seconds: 0.07, share: 0.5 },
      { seconds: 0.06, share: 0.8 },
      { seconds: 0.09, share: 0.3 },
      { seconds: 0.07, share: 1 },
      { seconds: 0.06, share: 0.55 },
      { seconds: 0.08, share: 0.85 },
      { seconds: 0.1, share: 0.4 },
      { seconds: 0.24, share: 0.5 },
      { seconds: 0.07, share: 0.95 },
      { seconds: 0.06, share: 0.45 },
      { seconds: 0.08, share: 1 },
      { seconds: 0.07, share: 0.6 },
      { seconds: 0.09, share: 0.9 },
      { seconds: 0.07, share: 0.4 },
      { seconds: 0.08, share: 0.7 },
      { seconds: 0.12, share: 0.3 },
    ],
    blink: { count: 3, gap: 0.1, close: 0.06, dwell: 0.02, open: 0.12 },
    swallow: 0.12,
  } as const satisfies ITearful;

  /** An exasperated roll of the eyes, the lips pressed on it. Authored choices. */
  export const EYE_ROLL = {
    intensity: 1,
    step: 0.18,
    counterTilt: 6,
    aside: {
      leading: { eyeLookOut: 0.8 },
      following: { eyeLookIn: 0.8 },
      central: {},
    },
    top: {
      eyeLookUpLeft: 0.9,
      eyeLookUpRight: 0.9,
      browOuterUpLeft: 0.35,
      browOuterUpRight: 0.35,
      mouthPressLeft: 0.3,
      mouthPressRight: 0.3,
    },
  } as const satisfies Omit<IEyeRoll, "direction">;

  /** A nervous swallow. Authored choices. */
  export const GULP = { intensity: 1, step: 0.2 } as const satisfies IGulp;

  /** The dart of the eyes that may go with {@link GULP}; state its `side`. Authored choice. */
  export const GULP_DART = {
    shape: {
      leading: { eyeLookOut: 0.5 },
      following: { eyeLookIn: 0.5 },
      central: {},
    },
  } as const satisfies Omit<NonNullable<IGulp["dart"]>, "side">;

  /** Playful beats. Authored choices. */
  export const PLAYFUL_BEATS = {
    /** A sulk with the lips out. */
    pout: {
      intensity: 1, rise: 0.3, hold: 1.2, leave: 0.3,
      channels: { mouthPucker: 0.55, mouthShrugLower: 0.5, browInnerUp: 0.3 },
      head: { pitch: 6 },
    },
    /** A cheeky tongue. */
    tongueOut: {
      intensity: 1, rise: 0.25, hold: 0.8, leave: 0.25,
      channels: { tongueOut: 0.7, jawOpen: 0.25, mouthSmileLeft: 0.3, mouthSmileRight: 0.3, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
      head: { pitch: 3 },
    },
  } as const satisfies Record<string, IShaped>;

  /** Short reaction beats. Authored choices. */
  export const REACTIONS = {
    /** Suspicious. */
    squint: {
      intensity: 1, rise: 0.25, hold: 1, leave: 0.3,
      channels: EMOTION_FACES.squinting.lead,
      head: { pitch: 2, crane: 3 },
    },
    /** Shocked. */
    wideEyed: {
      intensity: 1, rise: 0.1, hold: 0.8, leave: 0.3,
      channels: {
        eyeWideLeft: 0.85, eyeWideRight: 0.85, browInnerUp: 0.55, browOuterUpLeft: 0.55, browOuterUpRight: 0.55,
      },
    },
    /** A flare on a sharp breath in. */
    nostrilFlare: {
      intensity: 1, rise: 0.15, hold: 0.6, leave: 0.3,
      channels: {
        nostrilDilateLeft: 0.85, nostrilDilateRight: 0.85, mouthPressLeft: 0.4, mouthPressRight: 0.4,
        neckTensionLeft: 0.45, neckTensionRight: 0.45,
      },
      chest: -4,
    },
  } as const satisfies Record<string, IShaped>;
}
