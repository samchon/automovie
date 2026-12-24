import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanStagger,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { repeated } from "../../../internal/carriage/repeated";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import { besides } from "../../../internal/gesture/besides";
import { handPlace } from "../../../internal/gesture/handPlace";
import { handDigits } from "../../../internal/hand/handDigits";
import type { IIdle } from "../../../internal/idle/IIdle";
import { idlePlay } from "../../../internal/idle/idlePlay";
import { besideSole } from "../../../internal/play/besideSole";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { backedSole } from "../../../internal/reaction/backedSole";
import { windmill } from "../../../internal/reaction/windmill";
import { AutoMovieMotionHumanForce } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";

/** Staged responses to threats and physical responses to loads. */
export namespace AutoMovieMotionHumanReaction {
  /** Seconds to seat contact, from seat to back, and resting on the back. */
  export interface IKnockdown {
    seated: number;
    roll: number;
    hold: number;
  }

  /** Buckle onto the seat and roll supine on the same floor. */
  export function knockdown(
    { seated, roll, hold }: IKnockdown,
  ): IAutoMovieMotionHumanPlay {
    return response("knockdown", {
      phases: [
        { name: "falling", length: seated, fixed: true, event: false },
        { name: "seated", length: roll, fixed: true },
        { name: "down", length: hold, fixed: true, still: true },
      ],
      names: { seated: "stroke", down: "relax" },
    }, AutoMovieMotionHumanBase.lieDown({
      start: "start",
      // A knocked-down body falls onto its seat instead of lowering there.
      route: [
        { posture: "sit", time: "seated", balance: "free" },
        { posture: "supine", time: "down" },
      ],
    }), { decisive: "seated" });
  }

  export interface IBalanceRecovery {
    /** World impulse in newton-seconds. */
    impulse: IAutoMovieVector3;
    /** Seconds before and after the disturbance. */
    wait: number;
    recover: number;
  }

  /**
   * Let the body absorb the disturbance or take capture steps.
   *
   * @param props The impulse, the wait before it and the recovery.
   * @returns The play. An impulse that no step can catch is reported with the largest that
   *   can be; the film then keeps the wait before it and nothing of the recovery.
   */
  export function balanceRecovery(
    { wait, recover, impulse }: IBalanceRecovery,
  ): IAutoMovieMotionHumanPlay {
    const play = response(
      "balanceRecovery",
      {
        phases: [
          { name: "wait", length: wait, fixed: true, event: false },
          { name: "disturbed", length: recover, fixed: true },
        ],
      },
      AutoMovieMotionHumanStep.capture({
        time: "disturbed",
        end: "end",
        impulse,
      }),
      {
        decisive: "disturbed",
        interrupts: {
          any: [
            {
              window: { start: "disturbed", end: 1 },
              kind: "inertialize",
              entry: 0,
              keep: ["grip"],
            },
          ],
        },
      },
    );
    return {
      ...play,
      law: { ...play.law, onBaseFailure: { events: "none", policy: "omit" } },
    };
  }

  export interface IIceSlip {
    side: AutoMovieHumanSide;
    /** Heel travel in metres along the entered heading. */
    travel: number;
    /** Seconds sliding and righting the trunk. */
    slip: number;
    recover: number;
    /** Backward lean in degrees at the new plant. */
    lean: number;
  }

  /** Slide one bearing heel while keeping the opposite foot planted. */
  export function slipOnIce(
    { side, travel, slip, recover, lean }: IIceSlip,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "slipOnIce",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "footSlide", name: "heel" },
        parts: [
          {
            type: "input",
            operation: "trunkLean",
            name: "lean",
            over: ["base"],
          },
        ],
        policy: { decisive: "slipped" },
      },
      binding: {
        timing: {
          phases: [
            { name: "slipped", length: slip, fixed: true },
            { name: "caught", length: recover, fixed: true },
          ],
          names: { end: "recovered" },
        },
        operands: {
          heel: AutoMovieMotionHumanFoot.slide({
            side,
            start: "slipped",
            end: "caught",
            part: "heel",
            along: { x: 0, y: 0, z: travel },
          }),
          lean: AutoMovieMotionHumanTrunk.lean({
            start: "slipped",
            end: "recovered",
            rise: { start: "slipped", end: "caught" },
            fall: { start: "caught", end: "recovered" },
            toward: { type: "heading", azimuth: 180 },
            angle: lean,
            share: "spine",
          }),
        },
      },
    };
  }

  /** What a wet floor does to somebody who treads on it. */
  export interface IWetSlip extends IAutoMovieMotionHumanTemplateParams {
    /** The foot that slides away. */
    slipFoot: AutoMovieHumanSide;

    /**
     * Metres it slides ahead.
     *
     * @exclusiveMinimum 0
     */
    slide: number;

    /**
     * Seconds until the arms are flung out, and until the foot has slid as far as it goes.
     *
     * @exclusiveMinimum 0
     */
    fling: number;
    slip: number;

    /** The way of each hand round its shoulder. */
    arms: Readonly<Record<AutoMovieHumanSide, windmill.ICircle>>;

    /** The other foot catches the body, or it falls. */
    outcome: ICatch | IFall;
  }

  /** The other foot is set down in time. */
  export interface ICatch {
    type: "recover";

    /**
     * Seconds to set the other foot down, to stand there with the breath caught, and to
     * stand up.
     *
     * @exclusiveMinimum 0
     */
    seconds: { step: number; hold: number; rise: number };

    /** Where it goes from where it stood, in shoulder half-widths out and ahead, and the metres it is lifted. */
    step: { out: number; ahead: number; lift: number };

    /** Degrees the knees bend with the foot away, and over the wide stance. */
    knees: { slid: number; caught: number };

    /** Degrees the trunk goes back with the foot away, and ahead over the wide stance. */
    trunk: { back: number; ahead: number };
  }

  /** Both feet are lost, and the seat and the hands take the fall. */
  export interface IFall {
    type: "fall";

    /**
     * Seconds until the seat strikes, until the body is at rest, and at rest.
     *
     * @exclusiveMinimum 0
     */
    seconds: { drop: number; settle: number; hold: number };

    /**
     * What strikes the floor behind the body with the seat. A trunk that is to land on
     * its forearms goes back farther than one that lands on its palms.
     */
    brace: "hand" | "forearm";

    /**
     * The body with the left foot away, as the seat strikes and at rest; mirrored for the
     * right foot. The soles, the seat and the hands bear, so a shape states only what the
     * author chooses: the tilt, how far a knee is bent and which way the arms go back.
     */
    shapes: { slid: Shape; struck: Shape; rested: Shape };
  }
  /**
   * Lose a foot on a wet floor, with the arms flung round, and catch oneself or fall.
   *
   * Play it as the foot bears, such as after a walk that ends on the wet patch.
   *
   * @param props The foot, how far and how fast it goes, the arms and the outcome, such as
   *   {@link WET_SLIPS}.
   * @returns The play. The foot is away at `slid`; the body is caught at `caught` and
   *   stands at the end, or strikes the floor at `struck` and ends seated on it.
   */
  export function wetFloorSlipAndRecover(
    props: IWetSlip,
  ): IAutoMovieMotionHumanPlay {
    const { outcome, fling, slip } = props;
    const opening = [
      { name: "slipping", length: fling, event: false },
      { name: "flung", length: slip },
    ] as const;
    const played = outcome.type === "recover"
      ? caught(props, outcome)
      : fallen(props, outcome);
    return supportedPlay({
      name: "wetFloorSlipAndRecover",
      decisive: "slid",
      ...played,
      phases: [...opening, ...played.phases],
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    });
  }

  function response(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    body: IAutoMovieMotionHumanOperand,
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: body.type, name: "body" },
        parts: [],
        policy,
      },
      binding: { timing, operands: { body } },
    };
  }

  function gesture(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    layers: readonly IAutoMovieMotionHumanOperand[],
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
    feet?: IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: feet
          ? { type: "input", operation: feet.type, name: "feet" }
          : AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "layers", over: ["base"] }],
        policy,
      },
      binding: {
        timing,
        groups: { layers },
        ...(feet && { operands: { feet } }),
      },
    };
  }

  /** The joints it leaves out follow from what bears the body. */
  type Shape = IAutoMovieMotionHumanPose.IBodyShape;

  type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;

  function caught(
    { slipFoot, slide, arms }: IWetSlip,
    { seconds, step, knees, trunk }: ICatch,
  ) {
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(slipFoot);
    const lean = (
      start: string,
      end: string,
      there: string,
      leave: string,
      azimuth: number,
      angle: number,
    ) =>
      AutoMovieMotionHumanTrunk.lean<string>({
        start,
        end,
        rise: { start, end: there },
        fall: { start: leave, end },
        toward: { type: "heading", azimuth },
        angle,
        share: "hips",
      });
    return {
      phases: [
        { name: "slid", length: seconds.step },
        { name: "caught", length: seconds.hold },
        { name: "rising", length: seconds.rise },
      ],
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "end",
        lift: step.lift,
        steps: [
          {
            side: slipFoot,
            leave: "start",
            time: "slid",
            slide: true,
            kept: true,
            point: "sole",
            target: backedSole(slipFoot, -slide),
          },
          {
            side: other,
            leave: "slid",
            time: "caught",
            kept: true,
            point: "sole",
            target: besideSole(other, step.out, step.ahead),
          },
        ],
        sink: [
          { time: "slid", depth: { type: "knee", degrees: knees.slid } },
          { time: "caught", depth: { type: "knee", degrees: knees.caught } },
          { time: "rising", depth: { type: "knee", degrees: knees.caught } },
        ],
      }),
      work: [
        ...SIDES.map((side) => windmill({ side, circle: arms[side], start: "flung", end: "caught", back: "end" })),
        lean("start", "caught", "slid", "slid", 180, trunk.back),
        lean("slid", "end", "caught", "rising", 0, trunk.ahead),
        ...besides({ reached: "flung", leave: "rising", face: GESTURE_FACES.shocked }),
      ],
    };
  }

  /**
   * The slip that ends on the floor.
   *
   * @todo The compiler refuses `travel` of a support contact, a sole that glides over the
   *   floor, and `balance` of a support key, a body that is let fall. Both then play as
   *   they stand.
   */
  function fallen(
    { slipFoot, slide, arms }: IWetSlip,
    { seconds, brace, shapes }: IFall,
  ) {
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(slipFoot);
    const key = (
      time: string,
      posture: Shape,
    ): IAutoMovieMotionHumanBase.ISupportKey<string> =>
      ({
        time,
        posture,
        balance: "free",
        ...(slipFoot === "right" ? { mirrored: true } : {}),
      });
    const glide = { type: "glide", axis: { x: 0, y: 0, z: 1 } } as const;
    const contacts: readonly Contact[] = [
      { effector: { type: "foot", side: slipFoot }, end: "slid", travel: glide },
      { effector: { type: "foot", side: slipFoot }, start: "slid", target: backedSole(slipFoot, -slide) },
      { effector: { type: "foot", side: other }, end: "slid" },
      // The other sole goes from under the body as well.
      { effector: { type: "foot", side: other }, start: "slid", travel: glide },
      { effector: { type: "pelvis" }, start: "struck" },
      ...SIDES.map((side): Contact => ({
        effector: brace === "hand" ? { type: "hand", side, surface: "palm" } : { type: "forearm", side }, start: "struck",
      })),
    ];
    return {
      phases: [
        { name: "slid", length: seconds.drop },
        { name: "struck", length: seconds.settle },
        { name: "rested", length: seconds.hold, still: true },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts,
        keys: [
          { time: "start", posture: "entered", stop: true },
          key("slid", shapes.slid),
          { ...key("struck", shapes.struck), stop: true },
          { ...key("rested", shapes.rested), stop: true },
          { ...key("end", shapes.rested), stop: true },
        ],
        balance: "free",
        ends: "seated",
      }),
      work: [
        ...SIDES.map((side) => windmill({ side, circle: arms[side], start: "flung", end: "slid", back: "struck" })),
        ...besides({ end: "struck", reached: "flung", leave: "slid", face: GESTURE_FACES.shocked }),
        ...besides({ start: "slid", reached: "struck", leave: "end", face: GESTURE_FACES.wincing }),
      ],
    };
  }

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

  const FLUNG = { out: 0.45, ahead: 0.25, radius: 1.3, turns: 1 } as const;

  /** A slip that is caught and one that ends on the floor. The numbers are authored choices. */
  export const WET_SLIPS = {
    recover: {
      slide: 0.35, fling: 0.12, slip: 0.23, arms: { left: { ...FLUNG, from: 0 }, right: { ...FLUNG, from: 120 } },
      outcome: {
        type: "recover", seconds: { step: 0.35, hold: 0.9, rise: 0.8 }, step: { out: 0.7, ahead: 0.4, lift: 0.05 },
        knees: { slid: 35, caught: 50 }, trunk: { back: 16, ahead: 28 },
      },
    },
    fall: {
      slide: 0.5, fling: 0.12, slip: 0.25, arms: { left: { ...FLUNG, from: 0 }, right: { ...FLUNG, from: 120 } },
      outcome: {
        type: "fall", seconds: { drop: 0.35, settle: 0.4, hold: 1 }, brace: "hand",
        shapes: {
          slid: {
            pitch: -16, joints: { neck: { flexion: 12 }, leftLowerLeg: { flexion: 12 }, rightLowerLeg: { flexion: 48 } },
          },
          struck: {
            pitch: -28,
            joints: {
              neck: { flexion: 24 }, leftLowerLeg: { flexion: 32 }, rightLowerLeg: { flexion: 80 },
              leftUpperArm: { flexion: -38, abduction: 28 }, rightUpperArm: { flexion: -38, abduction: 28 },
            },
          },
          // The seat, the left sole and both palms stay where they landed.
          rested: { pitch: -22, joints: { neck: { flexion: 14 }, rightLowerLeg: { flexion: 82 } } },
        },
      },
    },
  } as const satisfies { [Type in IWetSlip["outcome"]["type"]]: Omit<IWetSlip, "slipFoot"> };

  /** A throw names the partner and the fulcrum the body rolls over. */
  export type IPerturb =
    | Omit<IAutoMovieMotionHumanPerturb.IParams, "outcome" | "partner" | "fulcrum" | "on"> & {
        outcome?: Exclude<IAutoMovieMotionHumanPerturb.IParams["outcome"], "thrown">;
      }
    | IAutoMovieMotionHumanPerturb.IParams & {
        outcome: "thrown";
        partner: string;
        fulcrum: NonNullable<IAutoMovieMotionHumanPerturb.IParams["fulcrum"]>;
      };

  /** Answer the actual load and let the response determine its duration. */
  export function perturb(props: IPerturb): IAutoMovieMotionHumanPlay {
    const { manner, outcome } = props;
    return response("perturb", {
      ...(manner === undefined ? {} : { manner }),
      phases: [{
        name: "answer", event: false,
        length: { type: "operation", operation: { type: "input", name: "body" } },
      }],
    }, outcome === "thrown"
      ? AutoMovieMotionHumanForce.pivot({
          start: "start", end: "end", by: props.partner, fulcrum: props.fulcrum,
          ...(props.on === undefined ? {} : { on: props.on }),
        })
      : AutoMovieMotionHumanForce.respond({
          start: "start", end: "end",
          ...(outcome === undefined || outcome === "auto" ? {} : {
            outcome: outcome === "yield" ? "drawn" : outcome,
          }),
        }), {});
  }

  /** Catch a push at the stated speed. The first landing closes the swing. */
  export function stagger(
    { target, speed, manner }: IAutoMovieMotionHumanStagger.IParams
  ): IAutoMovieMotionHumanPlay {
    const operation = { type: "input", name: "body" } as const;
    return response(
      "stagger",
      {
        ...(manner === undefined ? {} : { manner }),
        phases: [
          {
            name: "pushed",
            fixed: true,
            event: false,
            length: { type: "operation", operation, end: "tipped" },
          },
          {
            name: "tipped",
            fixed: true,
            length: {
              type: "operation",
              operation,
              start: "tipped",
              end: "caught",
            },
          },
          {
            name: "caught",
            length: { type: "operation", operation, start: "caught" },
          },
        ],
        names: { caught: ["stroke", "relax"] },
      },
      AutoMovieMotionHumanForce.respond({
        start: "start",
        end: "end",
        outcome: "step",
        push: {
          speed,
          ...(target === undefined ? {} : { from: AutoMovieMotionHumanFrame.of({ target }) }),
        },
      }),
      { decisive: "caught" },
    );
  }

  /** A start at something that drives the body back. */
  export interface IJumpBack extends IAutoMovieMotionHumanTemplateParams {
    /**
     * What startles. The performer backs straight away from it, looks at it and faces it;
     * straight back and with a free gaze when absent. A hop has only its flight to turn
     * in, so somebody who is startled from behind turns round first.
     */
    stimulus?: IAutoMovieMotionTarget;

    /**
     * Metres the feet go back.
     *
     * @exclusiveMinimum 0
     */
    retreat: number;

    /** Both feet off the floor, or one foot after the other. */
    way: IHopBack | IStepBack;

    /**
     * Seconds the fright stays, and to calm down.
     *
     * @exclusiveMinimum 0
     */
    seconds: { startled: number; calm: number };

    /** The rest of the body at its most startled. */
    shape: IFright;
  }

  /** A hop back. Its height follows from the time in the air. */
  export interface IHopBack {
    type: "hop";

    /**
     * Seconds to load the legs, to push off, in the air, and to take up the landing.
     *
     * @exclusiveMinimum 0
     */
    seconds: { load: number; push: number; flight: number; land: number };

    /**
     * The legs loaded, and bent over the landing. The hips and the ankles follow from the
     * soles on the floor where a shape states the knees alone.
     */
    shapes: { loaded: Shape; landed: Shape };
  }

  /** Two quick steps back. */
  export interface IStepBack {
    type: "step";

    /** The foot that goes first. */
    lead: AutoMovieHumanSide;

    /**
     * Seconds before the first foot leaves, and of each step.
     *
     * @exclusiveMinimum 0
     */
    seconds: { load: number; first: number; second: number };

    /** Metres a foot is lifted. */
    lift: number;
  }

  /** The hands, the shoulders and the breath of somebody startled. */
  export interface IFright {
    /** Where the free hands are thrown; a hand that holds something keeps it. */
    hands: readonly Pick<IHandPhrase.IHand, "side" | "at" | "fingers">[];

    /** Clinical degrees added while startled, such as raised shoulders. */
    angles: IAutoMovieMotionHumanPose.Angles;

    /** Breaths drawn after it: what a breath moves, and how many. */
    breath: { angles: IAutoMovieMotionHumanPose.Angles; count: number };
  }

  /**
   * Jump back from something, stare at it and calm down.
   *
   * @param props What startles, how far and how the feet go back, and the shape, such as
   *   {@link JUMP_BACK}.
   * @returns The play. The feet leave at `leap`, are both down at `backed` and the body
   *   starts to calm at `calming`.
   */
  export function startledJumpBack(
    props: IJumpBack
  ): IAutoMovieMotionHumanPlay {
    const { retreat, way, seconds, shape, manner } = props;
    const from = props.stimulus === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.of({ target: props.stimulus });
    const back = (side: AutoMovieHumanSide) => backedSole(side, retreat, from);
    const { phases, base } = way.type === "hop"
      ? hopped(way, back, from)
      : stepped(way, back);
    return supportedPlay({
      name: "startledJumpBack", decisive: "leap", base, ...(manner === undefined ? {} : { manner }),
      phases: [
        ...phases, { name: "backed", length: seconds.startled }, { name: "calming", length: seconds.calm },
      ],
      work: [
        ...shape.hands.flatMap(({ side, at, fingers }) => [
          AutoMovieMotionHumanCustody.freeHand(side, AutoMovieMotionHumanReach.arm<string>({
            side, back: "end",
            stages: [{
              type: "goal", start: "landed", end: "calming",
              goal: {
                effector: { type: "hand", side, surface: "palm" }, target: "type" in at ? at : handPlace(side, at), align: "frame",
              },
            }],
          })),
          ...(fingers === undefined ? [] : [AutoMovieMotionHumanCustody.freeHand(side, AutoMovieMotionHumanHand.sequence<string>({
            side, start: "start", back: "end",
            keys: (["landed", "calming"] as const).map((time) => ({ time, digits: handDigits(side, fingers), stop: true })),
          }))]),
        ]),
        ...besides({
          reached: "landed", leave: "calming", angles: shape.angles, face: GESTURE_FACES.shocked,
          ...(from === undefined ? {} : { gaze: { target: from, recruit: "head" } }),
        }),
        ...repeated([{ angles: shape.breath.angles, repeat: { count: shape.breath.count } }], "backed", "end"),
      ],
    });
  }

  /**
   * Both feet leave the floor and land behind.
   *
   * @todo The compiler refuses `balance` of a support key, a weight that already goes back
   *   over the heels as the feet push off. It then plays as it stands.
   */
  function hopped(
    { seconds, shapes }: IHopBack, back: (
      side: AutoMovieHumanSide
    ) => IAutoMovieMotionFrameTarget,
    from: IAutoMovieMotionFrameTarget | undefined,
  ) {
    // The body turns to what startles it in the air.
    const facing = from === undefined
      ? {}
      : {
          facing: {
            type: "proportional" as const,
            of: { type: "root" as const },
            axes: "heading" as const,
            toward: from,
          },
        };
    return {
      phases: [
        { name: "loading", length: seconds.load, event: false },
        { name: "loaded", length: seconds.push },
        { name: "leap", length: seconds.flight },
        { name: "landed", length: seconds.land },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: SIDES.flatMap((side): Contact[] => [
          { effector: { type: "foot", side }, end: "leap" },
          {
            effector: { type: "foot", side },
            start: "landed",
            target: back(side),
          },
        ]),
        flights: [{ start: "leap", end: "landed" }],
        keys: [
          { time: "start", posture: "entered", stop: true },
          { time: "loaded", posture: shapes.loaded, balance: "free" },
          { time: "backed", posture: shapes.landed, ...facing, stop: true },
          { time: "calming", posture: shapes.landed, ...facing, stop: true },
          { time: "end", posture: {}, ...facing, stop: true },
        ],
        ends: "standing",
      }),
    };
  }

  function stepped(
    { lead, seconds, lift }: IStepBack,
    back: (side: AutoMovieHumanSide) => IAutoMovieMotionFrameTarget
  ) {
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
    return {
      phases: [
        { name: "loading", length: seconds.load, event: false },
        { name: "leap", length: seconds.first },
        { name: "landed", length: seconds.second },
      ],
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "end",
        lift,
        steps: [
          {
            side: lead,
            leave: "leap",
            time: "landed",
            point: "sole",
            target: back(lead),
          },
          {
            side: other,
            leave: "landed",
            time: "backed",
            point: "sole",
            target: back(other),
          },
        ],
      }),
    };
  }

  const THROWN = {
    from: { side: "chest" },
    out: 0.3,
    up: 0.3,
    ahead: 1,
    fingers: { x: 0.2, y: 1, z: 0.3 },
    palm: { x: 0, y: 0, z: 1 },
  } as const;

  const FRIGHT = {
    hands: [
      { side: "left", at: THROWN, fingers: "eased" },
      { side: "right", at: THROWN, fingers: "eased" },
    ],
    angles: {
      chest: [-4, 0, 0],
      leftShoulder: [0, 14, 0],
      rightShoulder: [0, 14, 0],
    },
    breath: {
      angles: {
        chest: [-4, 0, 0],
        leftShoulder: [0, 4, 0],
        rightShoulder: [0, 4, 0],
      },
      count: 3,
    },
  } as const;

  /** A hop and a quick step back, the palms out before the chest. The numbers are authored choices. */
  export const JUMP_BACK = {
    hop: {
      retreat: 0.35,
      seconds: { startled: 0.8, calm: 1.6 },
      shape: FRIGHT,
      way: {
        type: "hop",
        seconds: { load: 0.14, push: 0.1, flight: 0.2, land: 0.16 },
        shapes: {
          loaded: {
            pitch: 4,
            joints: {
              leftLowerLeg: { flexion: 42 },
              rightLowerLeg: { flexion: 42 },
            },
          },
          landed: {
            pitch: 8,
            joints: {
              leftLowerLeg: { flexion: 52 },
              rightLowerLeg: { flexion: 52 },
            },
          },
        },
      },
    },
    step: {
      retreat: 0.35,
      seconds: { startled: 0.8, calm: 1.6 },
      shape: FRIGHT,
      way: {
        type: "step",
        lead: "right",
        seconds: { load: 0.12, first: 0.24, second: 0.26 },
        lift: 0.04,
      },
    },
  } as const satisfies { [Type in IJumpBack["way"]["type"]]: Omit<IJumpBack, "stimulus"> };

  /** Somebody who does not know where they are. */
  export type ILookAround = IIdle & IAutoMovieMotionHumanTemplateParams & Required<Pick<IIdle, "habits">>;

  /**
   * Look from one thing to another and find no sense in it, on both feet.
   *
   * @param props The bearing, the looks and the seconds of the whole, such as one of
   *   {@link CONFUSED}.
   * @returns The play. Each look is there from `<name>Held` to `<name>Leave`, the eyes
   *   ahead of the head.
   */
  export function confusedLookAround(
    { manner, ...idle }: ILookAround
  ): IAutoMovieMotionHumanPlay {
    return idlePlay({
      name: "confusedLookAround",
      idle,
      base: AutoMovieMotionHumanBase.stand<string>({}),
      ...(manner === undefined ? {} : { manner }),
    });
  }

  /**
   * A place to look at two metres off at the height of the chest.
   *
   * @param azimuth Degrees from the way the performer faces, positive to their left.
   * @returns The place, in the axes of the hips.
   */
  export function aroundAt(azimuth: number): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: {
        type: "proportional",
        of: { type: "link", link: "hips" },
        axes: "heading",
        y: { from: { type: "link", link: "chest" } },
        yaw: azimuth,
      },
      axes: "of",
      z: { metres: 2 },
    };
  }

  const LOOKS = [
    {
      name: "lookLeft", after: { minimum: 0.05, maximum: 0.15 }, rise: 0.3, hold: 0.35, fall: 0.2,
      gaze: { target: aroundAt(50), recruit: "head" }, angles: { head: [0, 6, 0] },
    },
    {
      name: "lookRight", after: { minimum: 0.05, maximum: 0.1 }, rise: 0.35, hold: 0.35, fall: 0.2,
      gaze: { target: aroundAt(-50), recruit: "head" }, angles: { head: [0, -6, 0] },
    },
    {
      name: "lookBehind", after: { minimum: 0.05, maximum: 0.1 }, rise: 0.4, hold: 0.3, fall: 0.3,
      // The trunk turns by what the eyes and the head leave of the way.
      gaze: { target: aroundAt(-105), recruit: "trunk" },
    },
  ] as const;

  const PUZZLED = {
    settle: 0.3,
    release: 0.3,
    face: {
      name: "reactionPuzzled",
      bases: [],
      channels: {
        browDownLeft: 0.55,
        browOuterUpRight: 0.55,
        browInnerUp: 0.2,
        eyeSquintLeft: 0.35,
        mouthFrownLeft: 0.25,
        mouthPucker: 0.15,
      },
    },
  } as const;

  const ASKING = {
    from: { side: "hip" },
    out: 0.7,
    up: 0.5,
    ahead: 0.9,
    fingers: { x: 0.5, y: 0.1, z: 1 },
    palm: { x: 0, y: 1, z: 0 },
  } as const;

  /** To the left, to the right and over the right shoulder, one brow down and one up. The numbers are authored choices. */
  export const CONFUSED = {
    /** The hands hang. */
    plain: { ...PUZZLED, hold: 4.4, habits: LOOKS },

    /** The palms are turned up low at the end. */
    asking: {
      ...PUZZLED, hold: 5.8,
      habits: [...LOOKS, {
        name: "ask", after: { minimum: 0.05, maximum: 0.1 }, rise: 0.4, hold: 0.5, fall: 0.35,
        angles: { head: [0, 8, 0], leftShoulder: [0, 6, 0], rightShoulder: [0, 6, 0] },
        hands: [{ side: "left", at: ASKING, fingers: "eased" }, { side: "right", at: ASKING, fingers: "eased" }],
      }],
    },
  } as const satisfies Readonly<Record<string, ILookAround>>;

  /** The staging supplies the speed imparted by the shoving hand. */
  export function shoved(
    props: IAutoMovieMotionHumanStagger.IParams
  ): IAutoMovieMotionHumanPlay {
    return { ...stagger(props), name: "shoved" };
  }

  /** Drop under the threat and return to standing. */
  export function duck(
    props: Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0]
  ): IAutoMovieMotionHumanPlay {
    return { ...AutoMovieMotionHumanEveryday.crouch(props), name: "duck" };
  }

  /** Lower through the hands onto the front and remain there. */
  export function diveForCover(
    props: AutoMovieMotionHumanFloor.IDescent
  ): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanFloor.lieDown({ ...props, kind: "prone" }),
      name: "diveForCover",
    };
  }

  export interface IDodge {
    /** The performer's own side they step to. */
    side: AutoMovieHumanSide;
    /** Sideways travel in metres. */
    length: number;
    /** Seconds to land the near foot, then to restore the stance. */
    leadSeconds: number;
    followSeconds: number;
    /** Stance turn in degrees toward the performer's left, toward the right when negative; none when absent. */
    turn?: number;
  }

  /** Step aside once without replacing the entered upper-body guard. */
  export function dodge(
    { side, length, leadSeconds, followSeconds, turn }: IDodge
  ): IAutoMovieMotionHumanPlay {
    return response(
      "dodge",
      {
        phases: [
          { name: "lead", length: leadSeconds, fixed: true, event: false },
          { name: "follow", length: followSeconds, fixed: true },
        ],
      },
      AutoMovieMotionHumanStep.shuffle({
        travel: { type: "stance", direction: side, length },
        start: "start",
        end: "follow",
        follow: { type: "step", start: "follow", end: "end" },
        ...(turn === undefined ? {} : { turn }),
      }),
      { decisive: "step1" },
    );
  }

  export interface IStartle {
    target?: IAutoMovieMotionTarget;
    /** Seconds to reach the protective peak and return to rest. */
    rise: number;
    recover: number;
    /** Trunk lean and neck flexion in degrees at the peak. */
    lean: number;
    duck: number;
    /** Hip displacement in metres away from the threat. */
    shift: number;
    /** Authored fist goals in front of the face. Occupied hands keep their grips. */
    left: IAutoMovieMotionHumanEffectorGoal;
    right: IAutoMovieMotionHumanEffectorGoal;
  }

  export interface IFlinch extends IStartle {
    /** Fraction of the stated peak angles and shift. */
    intensity?: number;
  }

  /**
   * Reach the protective peak over `rise` seconds and return over `recover` seconds. Any
   * action may cut in at any instant, and a hand that holds something keeps it.
   */
  export function flinch(props: IFlinch): IAutoMovieMotionHumanPlay {
    const { target, rise, recover, lean, shift, duck, intensity } = props;
    const window = {
      start: "start",
      end: "end",
      ...(intensity === undefined ? {} : { peak: intensity }),
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    return gesture(
      "flinch",
      {
        phases: [
          { name: "strokeStart", length: rise, fixed: true },
          { name: "stroke", length: 0, fixed: true },
          { name: "relax", length: recover, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanTrunk.lean({
          ...window,
          share: "hips",
          angle: lean,
          shift,
          toward: target === undefined
            ? { type: "heading", azimuth: 180 }
            : {
                type: "target",
                target: AutoMovieMotionHumanFrame.of({ target }),
                away: true,
              },
        }),
        AutoMovieMotionHumanPose.add({
          ...window,
          angles: { neck: [duck, 0, 0] },
        }),
        cover("left", props.left),
        cover("right", props.right),
      ],
      {
        decisive: "stroke",
        interrupts: {
          any: [
            {
              kind: "inertialize",
              entry: 0,
              window: { start: 0, end: 1 },
              keep: ["grip"],
            },
          ],
        },
      },
    );
  }

  /** Use the full authored protective pose. */
  export function startle(props: IStartle): IAutoMovieMotionHumanPlay {
    return { ...flinch({ ...props, intensity: 1 }), name: "startle" };
  }

  export interface IContact {
    /** Seconds to reach the peak, hold and return. */
    rise: number;
    hold: number;
    recover: number;
    /** Fraction of the staged angles and displacement. */
    intensity?: number;
  }

  export interface IHead extends IContact {
    /** What the head turns from or to, such as the hand that strikes it. It decides the side. */
    target: IAutoMovieMotionTarget;
    /** Degrees of head turn and tilt. */
    yaw: number;
    roll: number;
  }

  export interface ITrunk extends IContact {
    /** What the trunk leans from or to; straight back or ahead when absent. */
    target?: IAutoMovieMotionTarget;
    /** Trunk lean in degrees. */
    lean: number;
    /** Hip travel in metres. */
    shift: number;
    /** Impact speed in degrees per second and the accompanying step on start, stroke, relax and end. */
    recoil?: {
      speed: number;
      feet: Omit<IAutoMovieMotionHumanBase.IFootwork<string>, "phases" | "start" | "end">;
    };
  }

  export type IGive = (IHead & { part: "head" } | ITrunk & { part: "trunk" }) & {
    way: "away" | "toward";
  };

  /** Yield on the entered support and keep both arms in their entered roles. */
  export function give(props: IGive): IAutoMovieMotionHumanPlay {
    const { rise, hold, recover, intensity } = props;
    const away: boolean = props.way === "away";
    const window = {
      start: "start",
      end: "end",
      ...(intensity === undefined ? {} : { peak: intensity }),
      rise: { start: "start", end: "stroke" },
      fall: { start: "relax", end: "end" },
    };
    const layer: IAutoMovieMotionHumanOperand = props.part === "trunk"
      ? AutoMovieMotionHumanTrunk.lean({
          ...window,
          share: "hips",
          angle: props.lean,
          shift: props.shift,
          ...(props.recoil && { recoil: props.recoil.speed }),
          toward: props.target === undefined
            ? { type: "heading", azimuth: away ? 180 : 0 }
            : {
                type: "target",
                target: AutoMovieMotionHumanFrame.of({ target: props.target }),
                away,
              },
        })
      : AutoMovieMotionHumanReach.side(
          {
            type: "toward",
            target: AutoMovieMotionHumanFrame.of({ target: props.target }),
            ...(away ? { other: true } : {}),
          },
          turn(props, "left"),
          turn(props, "right"),
        );
    return gesture(
      "give",
      {
        phases: [
          { name: "strokeStart", length: rise, fixed: true },
          { name: "stroke", length: hold, fixed: true, still: true },
          { name: "relax", length: recover, fixed: true },
        ],
      },
      [layer],
      { decisive: "strokeStart" },
      props.part === "trunk" && props.recoil
        ? AutoMovieMotionHumanBase.footwork({
            ...props.recoil.feet,
            start: "start",
            end: "end",
          })
        : undefined,
    );

    function turn(
      head: IHead,
      toward: AutoMovieHumanSide
    ): IAutoMovieMotionHumanOperand {
      return AutoMovieMotionHumanLook.tilt({
        ...window,
        toward,
        yaw: head.yaw,
        roll: head.roll,
      });
    }
  }

  /** Turn the head away from the passing hand. */
  export function slapped(props: IHead): IAutoMovieMotionHumanPlay {
    return {
      ...give({ ...props, part: "head", way: "away" }),
      name: "slapped",
    };
  }

  /** Follow the grabbing hand with the trunk. */
  export function grabbed(props: ITrunk): IAutoMovieMotionHumanPlay {
    return {
      ...give({ ...props, part: "trunk", way: "toward" }),
      name: "grabbed",
    };
  }

  /** Move the trunk away from the incoming hand. */
  export function leanBack(props: ITrunk): IAutoMovieMotionHumanPlay {
    return {
      ...give({ ...props, part: "trunk", way: "away" }),
      name: "leanBack",
    };
  }

  function cover(
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal
  ): IAutoMovieMotionHumanOperand {
    return AutoMovieMotionHumanCustody.freeHand(
      side,
      AutoMovieMotionHumanReach.arm({
        side,
        shape: "fist",
        back: "end",
        stages: [{ type: "goal", goal, start: "stroke", end: "stroke" }],
      }),
    );
  }
}
