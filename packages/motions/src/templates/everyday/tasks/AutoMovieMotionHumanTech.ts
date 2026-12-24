import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { sided } from "../../../internal/social-act/sided";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { earFrame } from "../../../internal/work/earFrame";
import { handWay } from "../../../internal/work/handWay";
import { padTap } from "../../../internal/work/padTap";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Use the devices a person carries or wears.
 *
 * Each act is a play over whatever the body does meanwhile: lay it over a stand, a seat
 * or a walk. It moves the head and the hands it names and leaves everything else to the
 * action beneath, so a free hand can gesture in a play of its own.
 *
 * @example
 *   A call taken while walking, with the free hand talking along.
 *   ```ts
 *   chain.play({ id: "walk", ...walk })
 *     .over({ id: "call", ...AutoMovieMotionHumanTech.phoneCallToEar(call) })
 *     .over({ id: "talk", ...beats });
 *   ```
 */
export namespace AutoMovieMotionHumanTech {
  /** The parameters of {@link phoneCallToEar}. */
  export interface IPhoneCall extends IAutoMovieMotionHumanTemplateParams {
    /** The phone that `hand` holds by its `grip` as the action is entered. */
    readonly phone: IAutoMoviePropRef<"grip" | "screen" | "earpiece">;

    /** The hand that holds it, and the ear on its side. */
    readonly hand: AutoMovieHumanSide;

    /**
     * Where the display is read, +Y out of the glass and +Z down the phone, such as a
     * place ahead of the chest that faces the eyes.
     */
    readonly view: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to bring it there; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly raise?: number;

    /**
     * Seconds the display is looked at, before the call and again after it.
     *
     * @exclusiveMinimum 0
     */
    readonly glance: number;

    /** The thumb takes the call; it is on already when absent. */
    readonly answer?: ITap;

    /** The thumb ends the call; the other side does when absent. */
    readonly hangUp?: ITap;

    /**
     * Seconds from the display to the ear, and again back.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * Where the phone points from the ear, in the head's axes with +X out of that ear,
     * +Y up and +Z ahead. Its microphone lies that way.
     */
    readonly along: IAutoMovieVector3;

    /** What the head and the face do through the call, such as a cant toward the phone. */
    readonly body?: besides.IBody;

    /**
     * What happens at the ear, in order.
     *
     * @minItems 1
     */
    readonly stretches: readonly ICallStretch[];

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** The pad of the thumb of the holding hand on the display. */
  export type ITap = padTap.ITap;

  /** A stretch of a call. A talk opens at `<name>` and a cradle at `<name>Pressed`. */
  export type ICallStretch = ITalk | ICradle;

  /** Talk or listen with the phone in the hand. */
  export interface ITalk {
    readonly type: "talk";

    readonly name: string;

    /**
     * Seconds of it.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /** Nods all through it; none when absent. */
    readonly nods?: INods;
  }

  /** Nods of a listener. */
  export interface INods {
    /**
     * How often the head goes down.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Degrees it goes down. */
    readonly degrees: number;
  }

  /**
   * Hold the phone between the ear and the shoulder. They press on it from
   * `<name>Pressed`, the hand lets go at `<name>` and has the phone again at
   * `<name>Taken`.
   */
  export interface ICradle {
    readonly type: "cradle";

    readonly name: string;

    /**
     * What the shoulder and the head do to press it there.
     *
     * @todo Waits for an object held between two parts of one body. Then the shoulder rises
     *   and the head cants until both touch the phone, and this states only how firmly.
     */
    readonly press: besides.IBody;

    /**
     * Seconds they take, the hand still on the phone.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /**
     * Seconds the phone is held so.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds the hand takes to leave the phone, and again to come back to it. Both lie
     * within `seconds`.
     *
     * @exclusiveMinimum 0
     */
    readonly hand: number;
  }

  /**
   * Directions of a phone at an ear, with +X out of the ear, +Y up and +Z ahead. The
   * numbers are authored choices.
   */
  export const ALONG = {
    /** The microphone beside the corner of the mouth. */
    mouth: { x: 0, y: -0.75, z: 0.65 },

    /** Flatter, as a phone lies on a raised shoulder. */
    shoulder: { x: 0, y: -0.35, z: 0.95 },
  } as const satisfies Record<string, IAutoMovieVector3>;

  /**
   * Take a call: look at the display, answer, hold the phone at the ear and end it.
   *
   * It publishes `viewed`, `answered`, the names of the stretches, `lowered` as the
   * phone leaves the ear, `viewedAgain` and `hungUp`. The arm of the hand, the head and
   * whatever the body moves are its own, and the other hand is free.
   *
   * @param props The phone, its places and what happens at the ear.
   * @returns The play. The phone is still in the hand at its end.
   */
  export function phoneCallToEar(props: IPhoneCall): IAutoMovieMotionHumanPlay {
    const { phone, hand, view, raise, glance, answer, hangUp, lift, along, body, stretches, withdraw, manner } = props;
    const screen: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: phone,
      site: "screen",
    };
    const ear: IAutoMovieMotionFrameTarget = earFrame(hand, along);
    const atEar: string = opens(stretches[0]!);
    const first: padTap.ITouch = padTap(
      { stem: "answer", down: "answered", lifted: "viewLeft" },
      answer,
    );
    const last: padTap.ITouch = padTap(
      { stem: "hangUp", down: "hungUp", lifted: "viewLeftAgain" },
      hangUp,
    );
    /** The display before the eyes from one instant to another. */
    function read(
      start: string,
      end: string,
    ): IAutoMovieMotionHumanReach.IStage<string> {
      return {
        type: "goal",
        start,
        end,
        goal: {
          effector: { type: "held", prop: phone, site: "screen" },
          target: view,
          align: "frame",
        },
      };
    }
    const phases: Phase[] = [
      handWay({
        name: "start",
        side: hand,
        to: view,
        ...(raise === undefined ? {} : { seconds: raise }),
      }),
      { name: "viewed", length: glance },
      ...first.phases,
      { name: "viewLeft", length: lift, event: false },
    ];
    const operations: IAutoMovieMotionHumanOperand<string>[] = [
      AutoMovieMotionHumanLook.at<string>({
        target: screen,
        recruit: "head",
        start: "start",
        end: "viewLeft",
      }),
      AutoMovieMotionHumanLook.at<string>({
        target: screen,
        recruit: "head",
        start: "lowered",
        end: "viewLeftAgain",
      }),
      ...(body === undefined ? [] : besides({ ...body, start: "viewLeft", reached: atEar, leave: "lowered", end: "viewedAgain" })),
    ];
    // A hold of the phone in the hand ends where a cradle takes it over.
    let stages: IAutoMovieMotionHumanReach.IStage<string>[] = [
      read("viewed", "viewLeft"),
    ];
    let taken: string | undefined;
    let from: string = atEar;
    for (const [i, stretch] of stretches.entries()) {
      const { name } = stretch;
      const following: ICallStretch | undefined = stretches[i + 1];
      const next: string = following === undefined
        ? "lowered"
        : opens(following);
      if (stretch.type === "talk") {
        phases.push({ name, length: stretch.seconds });
        if (stretch.nods !== undefined) {
          const { count, degrees } = stretch.nods;
          operations.push(
            AutoMovieMotionHumanPose.add<string>({
              start: name,
              end: next,
              angles: { head: [degrees, 0, 0] },
              repeat: { count },
            }),
          );
        }
        continue;
      }
      const away: string = `${name}Away`;
      const back: string = `${name}Back`;
      const retaken: string = `${name}Taken`;
      phases.push(
        { name: `${name}Pressed`, length: stretch.settle },
        { name, length: stretch.hand },
        {
          name: away,
          event: false,
          length: {
            type: "split",
            of: stretch.seconds,
            lead: { type: "part", of: stretch.hand, share: 2 },
            take: "rest",
          },
        },
        { name: back, length: stretch.hand, event: false },
        { name: retaken, length: stretch.settle },
      );
      operations.push(
        ...besides({ ...stretch.press, start: `${name}Pressed`, reached: name, leave: retaken, end: next }),
        ...held(stages, taken, from, name, away),
      );
      taken = back;
      from = retaken;
      stages = [];
    }
    phases.push(
      { name: "lowered", length: lift },
      { name: "viewedAgain", length: glance },
      ...last.phases,
      { name: "viewLeftAgain", length: withdraw, event: false },
    );
    operations.push(...held(stages, taken, from, undefined, "end"));
    const taps: readonly IAutoMovieMotionHumanHand.ISequenceKey<string>[] = [
      ...first.keys,
      ...last.keys,
    ];
    if (taps.length !== 0)
      operations.push(AutoMovieMotionHumanHand.sequence<string>({ side: hand, keys: taps, back: "end", prop: phone }));
    return workPlay({
      name: "phoneCallToEar",
      beats: [{ phases, operations }],
      decisive: atEar,
      ...(manner === undefined ? {} : { manner }),
    });

    /**
     * One hold of the phone by the hand: from the entry or a new grip to a cradle that
     * takes the phone over, or to the end.
     */
    function held(
      before: readonly IAutoMovieMotionHumanReach.IStage<string>[],
      reach: string | undefined,
      grasped: string,
      cradled: string | undefined,
      end: string,
    ): readonly IAutoMovieMotionHumanOperand<string>[] {
      const listen = {
        type: "goal" as const,
        start: grasped,
        end: cradled ?? "lowered",
        goal: { effector: { type: "held", prop: phone, site: "earpiece" }, target: ear, align: "frame" } as const,
      };
      const grip: IAutoMovieMotionFrameTargetSite = {
        type: "site",
        entity: phone,
        site: "grip",
      };
      if (reach !== undefined)
        return [AutoMovieMotionHumanGrip.on<string>(cradled === undefined
          ? {
              target: grip, side: hand, start: reach, time: grasped, take: true,
              // It stays at the ear until it is lowered.
              stages: [{ type: "goal", start: "lowered", goal: listen.goal }, read("viewedAgain", "viewLeftAgain")],
            }
          : {
              target: grip, side: hand, start: reach, time: grasped, release: cradled, back: end,
              place: { via: "earpiece", target: { type: "wear", on: { type: "site", site: sided("ear", hand) }, seat: ear } },
            })];
      if (cradled === undefined)
        return [AutoMovieMotionHumanReach.arm<string>({
          side: hand, back: end, stages: [...before, listen, read("viewedAgain", "viewLeftAgain")],
        })];
      return [
        AutoMovieMotionHumanCustody.place<string>({
          prop: phone,
          side: hand,
          via: "earpiece",
          setback: 0,
          stages: before,
          start: "start",
          time: grasped,
          holdEnd: cradled,
          end,
          target: {
            type: "wear",
            on: { type: "site", site: sided("ear", hand) },
            seat: ear,
          },
        }),
      ];
    }
  }

  /** The parameters of {@link earbudsAndHeadphones}. */
  export type IListen = IEarbuds | IHeadphones | IOneEar;

  /** Take two earbuds out of their case and seat them, or put them back. */
  export interface IEarbuds extends IAutoMovieMotionHumanTemplateParams {
    readonly kind: "earbuds";

    readonly action: "on" | "off";

    /** The case that the other hand holds as the action is entered, and its lid. */
    readonly lid: ICaseLid;

    /** The hand that takes the buds. The other one holds the case. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The buds in the order they are worked.
     *
     * @minItems 1
     */
    readonly buds: readonly IBud[];

    /**
     * Metres off the ear where a bud turns from its way into its seat.
     *
     * @exclusiveMinimum 0
     */
    readonly setback: number;

    /**
     * Seconds to a bud; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of a bud's way between the case and the ear.
     *
     * @exclusiveMinimum 0
     */
    readonly carry: number;

    /**
     * Seconds of the twist into the ear, or out of it.
     *
     * @exclusiveMinimum 0
     */
    readonly twist: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** The lid of a case, flicked with the thumb of the hand that holds the case. */
  export interface ICaseLid {
    readonly case: string;

    /** The lid's hinge. */
    readonly hinge: string;

    /** The site on the lid under the thumb. It rides the hinge. */
    readonly pad: string;

    /** Degrees it opens. */
    readonly degrees: number;

    /**
     * Seconds the thumb takes to the lid.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds it opens, and again shuts.
     *
     * @exclusiveMinimum 0
     */
    readonly flick: number;
  }

  /** One bud. It is taken at `<name>Taken` and let go at `<name>Seated`. */
  export interface IBud {
    /** The stem of the published instants. */
    readonly name: string;

    /** The bud, whose site `earWear` faces the ear. */
    readonly prop: string;

    /** The site that is pinched, clear of the case and of the ear. */
    readonly grip: string;

    readonly ear: AutoMovieHumanSide;

    /** Its slot in the case. */
    readonly slot: string;

    /** The site of the bud that lies on the slot; its own origin when absent. */
    readonly foot?: string;

    /**
     * Where the +Z of `earWear` points before the ear and once it is seated, in the axes
     * of {@link ALONG}. The twist is the turn between the two.
     */
    readonly attitude: { readonly before: IAutoMovieVector3; readonly seated: IAutoMovieVector3 };
  }

  /** The places of a pair of headphones. */
  export interface IHeadphoneParts {
    /** Where the hand of each side takes its cup. */
    readonly cups: Readonly<Record<AutoMovieHumanSide, string>>;

    /** The inside of the band that lies on the crown, and the middle between the arms that lies at the neck. */
    readonly head: string;
    readonly neck: string;

    /** The slider that draws the band out. */
    readonly band: string;
  }

  /** The instant a stretch opens at. */
  function opens(stretch: ICallStretch): string {
    return stretch.type === "talk" ? stretch.name : `${stretch.name}Pressed`;
  }

  /** The places of the archetypes' headphones. A pair of one's own states its {@link IHeadphoneParts}. */
  export const HEADPHONES: IHeadphoneParts = {
    cups: { left: "leftCup", right: "rightCup" },
    head: "headWear",
    neck: "neckWear",
    band: "headbandStretch",
  };

  /** Put headphones on the head, take them off or lay them around the neck. */
  export interface IHeadphones extends IAutoMovieMotionHumanTemplateParams {
    readonly kind: "overEar";

    readonly action: "on" | "off" | "aroundNeck";

    /** The headphones, wherever they are: on a desk, on the head or around the neck. */
    readonly prop: string;

    /** Their places; {@link HEADPHONES} when absent. */
    readonly parts?: IHeadphoneParts;

    /**
     * Places of the band's inside on the way, such as over the crown and then ahead of
     * the face. The band clears the head on them.
     *
     * @minItems 1
     */
    readonly way: readonly IAutoMovieMotionFrameTarget[];

    /**
     * Where they end: the place of the band's inside on the crown, of the middle between
     * the arms at the neck, or of their own origin on a desk.
     */
    readonly seat: IAutoMovieMotionFrameTarget;

    /**
     * Metres the band is drawn out for its way over the head; none when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly stretch?: number;

    /**
     * Seconds to the cups; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of each piece of the way.
     *
     * @exclusiveMinimum 0
     */
    readonly carry: number;

    /**
     * Seconds until both hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Slip one cup behind its ear to hear the room. */
  export interface IOneEar extends IAutoMovieMotionHumanTemplateParams {
    readonly kind: "overEar";

    readonly action: "oneEar";

    /** The worn headphones. */
    readonly prop: string;

    /** Their places; {@link HEADPHONES} when absent. */
    readonly parts?: Pick<IHeadphoneParts, "cups" | "head">;

    /** The cup that is slipped, by the hand on its side. */
    readonly ear: AutoMovieHumanSide;

    /** The band's inside on the crown with that cup behind the ear. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to the cup; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds it is moved.
     *
     * @exclusiveMinimum 0
     */
    readonly slip: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Put earbuds or headphones on or away.
   *
   * It publishes `lidOpen`, `<name>Taken` and `<name>Seated` of each bud and `lidShut`,
   * or `cupsHeld` and `seated`. What is worn passes from the hand at the seated instant.
   *
   * @param props The device, what is done with it and its places.
   * @returns The play. A case stays in the hand that holds it.
   */
  export function earbudsAndHeadphones(
    props: IListen,
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name: "earbudsAndHeadphones",
      ...listened(props),
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    });
  }

  function listened(
    props: IListen,
  ): { readonly beats: readonly IWorkBeat[]; readonly decisive: string } {
    if (props.kind === "earbuds")
      return { beats: earbuds(props), decisive: `${props.buds[props.buds.length - 1]!.name}Seated` };
    return {
      beats: [props.action === "oneEar" ? oneEar(props) : headphones(props)],
      decisive: "seated",
    };
  }

  function earbuds(props: IEarbuds): readonly IWorkBeat[] {
    const { action, lid, hand, buds, setback, reach, carry, twist, withdraw } = props;
    const holder: AutoMovieHumanSide = hand === "left" ? "right" : "left";
    const thumb = {
      type: "contact",
      digit: "thumbPad",
      target: { type: "site", entity: lid.case, site: lid.pad },
    } as const;
    return [
      { phases: [{ name: "start", length: lid.reach, event: false }, { name: "lidHeld", length: lid.flick }], operations: [] },
      ...buds.map((
        { name, prop, grip, ear, slot, foot, attitude },
        i,
      ): IWorkBeat => {
        const target: IAutoMovieMotionFrameTargetSite = { type: "site", entity: prop, site: grip };
        const tip: IAutoMovieMotionHumanEffectorHeld = { type: "held", prop, site: "earWear" };
        const from: string = i === 0 ? "lidOpen" : `${buds[i - 1]!.name}Seated`;
        const after: string = `${name}Seated`;
        const before: IAutoMovieMotionHumanReach.IStage<string> = {
          type: "goal", start: `${name}Before`,
          goal: { effector: tip, target: earFrame(ear, attitude.before, setback), align: "frame" },
        };
        return {
          phases: [
            { ...handWay({ name: from, side: hand, to: target, ...(reach === undefined ? {} : { seconds: reach }) }), event: true },
            { name: `${name}Taken`, length: action === "on" ? carry : twist },
            { name: `${name}Before`, length: action === "on" ? twist : carry, event: false },
          ],
          operations: [AutoMovieMotionHumanGrip.on<string>({
            target, side: hand, start: from, time: `${name}Taken`, release: after, stages: [before],
            ...(i === buds.length - 1 ? { back: "lidFalling" } : {}),
            place: action === "on"
              ? { via: "earWear", target: { type: "wear", on: { type: "site", site: sided("ear", ear) }, seat: earFrame(ear, attitude.seated) } }
              : { ...(foot === undefined ? {} : { via: foot }), target: { type: "mount", entity: lid.case, site: slot } },
          })],
        };
      }),
      {
        phases: [
          { name: `${buds[buds.length - 1]!.name}Seated`, length: withdraw }, { name: "lidFalling", length: lid.flick, event: false },
          { name: "lidShut", length: lid.reach },
        ],
        operations: [
          AutoMovieMotionHumanMechanism.drive<string>({
            prop: lid.case, articulation: lid.hinge,
            keys: [
              { time: "lidHeld", travel: 0 }, { time: "lidOpen", travel: lid.degrees, stop: true },
              { time: "lidFalling", travel: lid.degrees, stop: true }, { time: "lidShut", travel: 0, stop: true },
            ],
          }),
          // The thumb goes with the lid and stays on it while the buds are worked.
          AutoMovieMotionHumanHand.sequence<string>({
            side: holder, prop: lid.case, back: "end",
            keys: ["lidHeld", "lidOpen", "lidFalling", "lidShut"].map((time) => ({ time, digits: [thumb], stop: true })),
          }),
        ],
      },
    ];
  }

  function headphones(props: IHeadphones): IWorkBeat {
    const { action, prop, parts: { cups, head, neck, band } = HEADPHONES, way, seat, stretch, reach, carry, withdraw } = props;
    const via: string | undefined = action === "on"
      ? head
      : action === "aroundNeck"
        ? neck
        : undefined;
    const lead: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: prop,
      site: cups.right,
    };
    const last: string = `way${way.length}`;
    return {
      phases: [
        handWay({ name: "start", side: "right", to: lead, ...(reach === undefined ? {} : { seconds: reach }) }),
        { name: "cupsHeld", length: carry },
        ...way.map((_, i): Phase => ({ name: `way${i + 1}`, length: carry, event: false })),
        { name: "seated", length: withdraw },
      ],
      operations: [
        ...(stretch === undefined ? [] : [AutoMovieMotionHumanMechanism.drive<string>({
          prop, articulation: band,
          keys: [
            { time: "cupsHeld", travel: 0 }, { time: "way1", travel: stretch, stop: true },
            { time: last, travel: stretch, stop: true }, { time: "seated", travel: 0, stop: true },
          ].filter(({ time }, i, keys) => keys.findIndex((key) => key.time === time) === i),
        })]),
        AutoMovieMotionHumanGrip.on<string>({
          target: lead, side: "right", start: "start", time: "cupsHeld", release: "seated", back: "end",
          stages: way.map((target, i) => ({
            type: "goal", start: `way${i + 1}`, goal: { effector: { type: "held", prop, site: head }, target, align: "frame" },
          })),
          place: via === undefined
            ? { target: { type: "rest", on: seat } }
            : {
                via,
                target: { type: "wear", on: { type: "site", site: action === "on" ? "crown" : "nape" }, seat },
              },
        }),
        // The other hand goes with its own cup.
        AutoMovieMotionHumanGrip.on<string>({
          target: { type: "site", entity: prop, site: cups.left }, side: "left",
          start: "start", time: "cupsHeld", release: "seated", back: "end", take: false,
        }),
      ],
    };
  }

  function oneEar(props: IOneEar): IWorkBeat {
    const { prop, parts: { cups, head } = HEADPHONES, ear, seat, reach, slip, withdraw } = props;
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: prop,
      site: cups[ear],
    };
    return {
      phases: [
        handWay({
          name: "start",
          side: ear,
          to: target,
          ...(reach === undefined ? {} : { seconds: reach }),
        }),
        { name: "cupsHeld", length: slip },
        { name: "seated", length: withdraw },
      ],
      operations: [
        AutoMovieMotionHumanGrip.on<string>({
          target,
          side: ear,
          start: "start",
          time: "cupsHeld",
          release: "seated",
          back: "end",
          place: {
            via: head,
            target: { type: "wear", on: { type: "site", site: "crown" }, seat },
          },
        }),
      ],
    };
  }

  type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
}
