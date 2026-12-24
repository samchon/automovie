import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTipHat,
  IAutoMovieMotionHumanWardrobeJacket,
  IAutoMovieMotionHumanWardrobeSide,
  IAutoMoviePropRef,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { ledPhrase } from "../../../internal/gesture/ledPhrase";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Put on headwear, clothes, small wear and bags, help someone into a coat, and work a staged zip. */
export namespace AutoMovieMotionHumanWardrobe {
  /** The authored placement and the placing hand's withdrawal. */
  export interface IPlacement {
    /** Final approach distance in metres. */
    setback: number;
    /** Straight withdrawal distance in metres. */
    retreat: number;
  }

  /** A held jacket and its measured collar frame on the wearer. */
  export interface IJacket
    extends Omit<IAutoMovieMotionHumanWardrobeJacket, "kind">, IPlacement {
    /** The jacket's wear socket at seating. */
    seat: IAutoMovieMotionFrameTargetOffset;
  }

  /** Times in seconds to seat the jacket and return the hand. */
  export interface IJacketOn extends IJacket {
    approach: number;
    recover: number;
  }

  /**
   * A held jacket laid on the performer's collar, on the author's own clock.
   *
   * @template Instant The instants the phases name.
   */
  export interface IJacketSeat<
    Instant extends string = string,
  > extends IJacket {
    /** The instant the hand starts toward the collar. */
    start: Instant;

    /** The instant the jacket is worn and the hand lets go. */
    worn: Instant;

    /** The instant the hand is back. */
    end: Instant;
  }

  /**
   * Lay a held jacket's wear socket on the performer's collar.
   *
   * Add the result to a composition that seats the jacket among other
   * movements. The chest wears the jacket from `worn`.
   *
   * @param props The held jacket, its carrying hand (the one that holds the
   *   jacket when absent) and the three instants.
   * @returns The placement to declare as a part.
   */
  export function prepareJacketSeat<Instant extends string>(
    props: IJacketSeat<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    const { prop, hand, seat, setback, retreat, start, worn, end } = props;
    function place(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanOperand<Instant> {
      return AutoMovieMotionHumanCustody.place<Instant>({
        prop,
        side,
        via: "wear",
        target: { type: "wear", on: { type: "link", link: "chest" }, seat },
        setback,
        retreat,
        start,
        time: worn,
        end,
      });
    }
    return hand === undefined
      ? AutoMovieMotionHumanReach.side(
          { type: "holder", prop },
          place("left"),
          place("right"),
        )
      : place(hand);
  }

  /** Seat the jacket at the collar before either sleeve passage. */
  export function jacketOn(p: IJacketOn): IAutoMovieMotionHumanPlay {
    return play(
      "jacketOn",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "jacketWorn", length: p.recover, fixed: true },
        ],
        names: { end: "relax" },
      },
      "jacketWorn",
      [
        prepareJacketSeat<string>({
          ...p,
          start: "start",
          worn: "jacketWorn",
          end: "relax",
        }),
      ],
      {
        held: [
          { prop: p.prop, ...(p.hand === undefined ? {} : { side: p.hand }) },
        ],
      },
    );
  }

  /** Duration in seconds of the approach and the return. */
  export interface IVisit {
    approach: number;
    recover: number;
  }

  /** A placement on another wearer, with the hold in seconds. */
  export interface IPartner
    extends
      Omit<IAutoMovieMotionHumanDressPartner, "hold">,
      IVisit,
      IPlacement {
    hold: number;
  }

  /** Bind the worn restraint to the second frame with the authored slack in metres. */
  export function bindPartner(
    p: IPartner & { bond: IAutoMovieMotionHumanCustody.IBond },
  ): IAutoMovieMotionHumanPlay {
    return partnerPlacement(p, p.bond);
  }

  /** Hold the jacket on the partner's collar until they take its weight. */
  export function coatPartner(
    p: IAutoMovieMotionHumanCoatPartner & IJacketOn,
  ): IAutoMovieMotionHumanPlay {
    const { prop, partner, seat, setback, retreat } = p;
    return play(
      "coatPartner",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "collarReady", length: p.hold, fixed: true },
          { name: "jacketWorn", length: p.recover, fixed: true },
        ],
        names: { end: "relax" },
      },
      "jacketWorn",
      [
        held(prop, p.hand, (side) =>
          AutoMovieMotionHumanCustody.place<string>({
            prop,
            side,
            via: "wear",
            setback,
            retreat,
            target: {
              type: "wear",
              on: { type: "link", entity: partner, link: "chest" },
              seat,
            },
            start: "start",
            time: "collarReady",
            holdEnd: "jacketWorn",
            end: "relax",
          }),
        ),
      ],
      { held: [{ prop }], partner: [{ partner }] },
    );
  }

  /** Release a held accessory onto the named region of another performer. */
  export function dressPartner(p: IPartner): IAutoMovieMotionHumanPlay {
    return partnerPlacement(p);
  }

  /** Hold the palm in its authored face-down frame and return to entry. */
  export function presentHand(
    p: IAutoMovieMotionHumanPresentHand & IVisit & { target: IAutoMovieMotionFrameTarget },
  ): IAutoMovieMotionHumanPlay {
    function present(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
      return AutoMovieMotionHumanReach.arm<string>({
        side,
        back: "end",
        stages: [
          {
            type: "goal",
            start: "ready",
            end: "relax",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: p.target,
              align: "frame",
            },
          },
        ],
      });
    }
    return play(
      "presentHand",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "ready", length: p.hold, fixed: true },
          { name: "relax", length: p.recover, fixed: true },
        ],
      },
      "ready",
      [
        p.side === undefined
          ? AutoMovieMotionHumanReach.side(
              { type: "dominant", limb: "hand", other: true },
              present("left"),
              present("right"),
            )
          : present(p.side),
      ],
      p.side === undefined ? {} : { free: [p.side] },
    );
  }

  /** Align the ring just beyond the fingertip and support the forearm from below. */
  export interface IRing
    extends Required<IAutoMovieMotionHumanSlipRing>, IVisit, IPlacement {
    /** The wear socket's frame before sliding onto the finger. */
    ready: IAutoMovieMotionFrameTarget;
    /** Shares along the proximal phalanx and the supported forearm. */
    share: number;
    supportShare: number;
    /** Seconds to align, slide on and withdraw the ring hand. */
    align: number;
    stroke: number;
    withdraw: number;
  }

  /** The free hand steadies the presented arm beyond the ring transfer. */
  export function slipRing(p: IRing): IAutoMovieMotionHumanPlay {
    const { partner: entity, prop, side, hand, share, setback, retreat } = p;
    const other = side === "left" ? "right" : "left";
    const digit = {
      index: "Index",
      middle: "Middle",
      ring: "Ring",
      little: "Little",
    }[p.finger];
    const on = {
      type: "segment",
      entity,
      share,
      link: `${hand}${digit}Proximal`,
    } as const;
    return play(
      "slipRing",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "supported", length: p.align, fixed: true },
          { name: "ready", length: p.stroke, fixed: true },
          { name: "strokeEnd", length: p.withdraw, fixed: true },
          { name: "relax", length: p.recover, fixed: true },
        ],
      },
      "strokeEnd",
      [
        AutoMovieMotionHumanReach.arm<string>({
          side: other,
          back: "end",
          stages: [
            {
              type: "goal",
              start: "supported",
              end: "relax",
              goal: {
                effector: { type: "hand", side: other, surface: "palm" },
                align: "contact",
                target: {
                  type: "segment",
                  entity,
                  link: `${hand}LowerArm`,
                  share: p.supportShare,
                  face: "down",
                },
              },
            },
          ],
        }),
        AutoMovieMotionHumanCustody.place<string>({
          prop,
          side,
          via: "wear",
          setback,
          retreat,
          start: "supported",
          time: "strokeEnd",
          end: "relax",
          stages: [
            {
              type: "goal",
              start: "ready",
              goal: {
                effector: { type: "held", prop, site: "wear" },
                target: p.ready,
                align: "frame",
              },
            },
          ],
          target: {
            type: "wear",
            on,
            seat: {
              type: "aimed",
              at: on,
              toward: { type: "link", entity, link: `${hand}${digit}Distal` },
              roll: { type: "link", entity, link: `${hand}Hand` },
            },
          },
        }),
      ],
      { held: [{ prop, side }], free: [other], partner: [{ partner: entity }] },
    );
  }

  /** Lift a worn hat by the brim and return the socket to its original seat. */
  export function tipHat(p: Required<IAutoMovieMotionHumanTipHat> & IVisit & {
    brim: string;
    lifted: IAutoMovieMotionFrameTarget;
    seat: IAutoMovieMotionFrameTarget;
    lift: number;
    lower: number;
  }): IAutoMovieMotionHumanPlay {
    const { prop, hand: side } = p;
    return play(
      "tipHat",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "strokeStart", length: p.lift, fixed: true },
          { name: "stroke", length: p.lower, fixed: true },
          { name: "strokeEnd", length: p.recover, fixed: true },
        ],
        names: { end: "relax" },
      },
      "stroke",
      [
        AutoMovieMotionHumanGrip.on<string>({
          target: { type: "site", entity: prop, site: p.brim },
          side,
          time: "strokeStart",
          release: "strokeEnd",
          back: "relax",
          stages: [
            {
              type: "goal",
              start: "stroke",
              goal: {
                effector: { type: "held", prop, site: "wear" },
                target: p.lifted,
                align: "frame",
              },
            },
          ],
          place: {
            via: "wear",
            target: {
              type: "wear",
              on: { type: "site", site: "crown" },
              seat: p.seat,
            },
          },
        }),
      ],
      { free: [side] },
    );
  }

  /** The prop's wear frame before the final approach, with times in seconds. */
  export interface IDressRow
    extends
      Omit<IAutoMovieMotionHumanDress.IParams, "item">,
      IVisit,
      IPlacement {
    ready: IAutoMovieMotionFrameTarget;
    stroke: number;
    /** Seconds steadying the seated item before the hands return. */
    hold: number;
  }

  /** Seat a held hat at the crown with the opposite palm at the temple. */
  export function dressHat(p: IDressRow): IAutoMovieMotionHumanPlay {
    return headwear("dressHat", p, HEADWEAR.hat);
  }

  /** Seat held glasses on the bridge while the other index finger steadies the ear. */
  export function dressGlasses(p: IDressRow): IAutoMovieMotionHumanPlay {
    return headwear("dressGlasses", p, HEADWEAR.glasses);
  }

  /** Staged zipper timings in seconds. */
  export interface IZip
    extends Omit<IAutoMovieMotionHumanWardrobeSide, "kind" | "held">, IVisit {
    kind: "closeZip" | "openZip";
    stroke: number;

    /** The slider's site on the garment, `zip` when absent. */
    site?: string;
  }

  /** A held rigid helmet and its authored phase lengths. */
  export interface IHelmet {
    /** The helmet with `hold`, `brace` and `wear` sites. */
    prop: string;

    /**
     * Positive seconds from entry to clearing the crown.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /**
     * Positive seconds from clearing the crown to seating the rim.
     *
     * @exclusiveMinimum 0
     */
    lower: number;

    /** Seconds to hold the seated helmet before releasing it. */
    seat: number;

    /** Time after release before the next action, in seconds. */
    recover: number;
  }

  /** A held neck loop, its recipient and the authored phase lengths. */
  export type IPlaceOverHead = IAutoMovieMotionHumanPlaceOverHead &
    Pick<IHelmet, "lift" | "lower" | "seat" | "recover">;

  /** Raise a held shell above the crown and release both grips after seating. */
  export function dressHelmet(p: IHelmet): IAutoMovieMotionHumanPlay {
    return overHead(p);
  }

  /** Lower a neck loop onto the recipient's nape before releasing it. */
  export function placeOverHead(p: IPlaceOverHead): IAutoMovieMotionHumanPlay {
    return overHead(p);
  }

  /** One staged opening and the three intervals in seconds. */
  export interface IThread {
    kind: "sleeveIn" | "sleeveOut" | "footwearOn" | "footwearOff";
    prop: string;
    side: AutoMovieHumanSide;
    /** Time to reach the opening. */
    approach: number;
    /** Time from opening to clearance. */
    passage: number;
    /** Time to return the limb after passage. */
    recover: number;
    /**
     * The site the limb passes. When absent it is the sleeve opening of the side, such as
     * `leftSleeveOpening`, or the `opening` of a shoe.
     */
    opening?: string;
    /**
     * The site of a shoe that the other hand holds. When absent it is `hold` on the way on,
     * and `heelLeft` or `heelRight` of the holding hand on the way off.
     */
    grip?: string;
  }

  /** Pass an arm through a sleeve or a seated foot through a held shoe. */
  export function thread(p: IThread): IAutoMovieMotionHumanPlay {
    const { side, prop, kind } = p;
    const sleeve = kind === "sleeveIn" || kind === "sleeveOut";
    const on = kind === "sleeveIn" || kind === "footwearOn";
    const opening = sleeve ? "sleeveOpening" : "footwearOpening";
    const clear = sleeve
      ? "sleeveClear"
      : on
        ? "footwearWorn"
        : "footwearClear";
    const hand = side === "left" ? "right" : "left";
    return play("thread", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: opening, length: p.passage, fixed: true },
        { name: clear, length: p.recover, fixed: true },
      ],
      names: { end: "relax" },
    }, clear, [
      AutoMovieMotionHumanReach.thread<string>({
        garment: prop, times: { opening, clear }, direction: on ? "on" : "off",
        limb: sleeve ? `${side}Arm` : `${side}Leg`,
        opening: p.opening ?? (sleeve ? `${side}SleeveOpening` : "opening"),
        ...(sleeve ? {} : { held: {
          hand, site: p.grip ?? (on ? "hold" : hand === "left" ? "heelLeft" : "heelRight"),
        } }),
      }),
    ], sleeve ? { free: [side] } : {
      base: "seated", planted: [hand],
      ...(on ? { held: [{ prop, side: hand }] } : { free: [hand] }),
    });
  }

  /** Where a thing sits on the head, and how the free hand steadies it there. */
  export interface IHeadwear {
    /** The region that carries the `wear` site. */
    readonly site: AutoMovieHumanoidRegion;

    /** The surface of the free hand and the region it touches, by its side. */
    readonly steadySurface: "palm" | "indexTip";
    readonly steadyRegion: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>;
  }

  function play(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    decisive: string,
    work: readonly IAutoMovieMotionHumanOperand[],
    require: IAutoMovieMotionHumanBase.IEntryRequirement,
    family?: "dress" | "wardrobe",
  ): IAutoMovieMotionHumanPlay {
    const release = [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ] as const;
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require }),
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: {
          decisive,
          ...(family === undefined ? {} : { family }),
          interrupts: family === "dress"
            ? { stand: release, walk: release }
            : { any: release },
        },
      },
      binding: { timing, groups: { work } },
    };
  }

  function held(
    prop: string,
    side: AutoMovieHumanSide | undefined,
    declare: (hand: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanOperand {
    return side === undefined
      ? AutoMovieMotionHumanReach.side(
          { type: "holder", prop },
          declare("left"),
          declare("right"),
        )
      : declare(side);
  }

  function partnerPlacement(
    p: IPartner,
    bond?: IAutoMovieMotionHumanCustody.IBond,
  ): IAutoMovieMotionHumanPlay {
    const { prop, partner, region, point, setback, retreat } = p;
    return play(
      bond === undefined ? "dressPartner" : "bindPartner",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "placed", length: p.hold, fixed: true },
          { name: "stroke", length: p.recover, fixed: true },
        ],
        names: { end: "relax" },
      },
      "stroke",
      [
        held(prop, p.side, (side) =>
          AutoMovieMotionHumanCustody.place<string>({
            prop,
            side,
            setback,
            retreat,
            start: "start",
            time: "placed",
            holdEnd: "stroke",
            end: "relax",
            target: {
              type: "wear",
              on: { type: "site", entity: partner, site: region },
            },
            ...(point === undefined ? {} : { via: point }),
            ...(bond === undefined ? {} : { bond }),
          }),
        ),
      ],
      { held: [{ prop }], partner: [{ partner }] },
    );
  }

  function overHead(p: IHelmet | IPlaceOverHead): IAutoMovieMotionHumanPlay {
    const times = { lifted: "lifted", placed: "placed", release: "release" };
    const { prop, lift, lower, seat, recover } = p;
    const loop = "partner" in p;
    const grip = loop && p.side !== undefined
      ? { prop, side: p.side }
      : { prop };
    return play(
      loop ? "placeOverHead" : "dressHelmet",
      {
        phases: [
          { name: "lift", length: lift, fixed: true, event: false },
          { name: "lifted", length: lower, fixed: true },
          { name: "placed", length: seat, fixed: true },
          { name: "release", length: recover, fixed: true },
        ],
        names: { end: "relax" },
      },
      "release",
      [
        AutoMovieMotionHumanReach.overHead<string>(
          loop
            ? { type: "neckLoop", ...grip, partner: p.partner, times }
            : { prop, wear: "wear", direction: "on", times },
        ),
      ],
      { held: [grip] },
    );
  }

  /** The seats of a hat and of glasses. */
  export const HEADWEAR = {
    hat: {
      site: "crown",
      steadySurface: "palm",
      steadyRegion: { left: "templeLeft", right: "templeRight" },
    },
    glasses: {
      site: "noseBridge",
      steadySurface: "indexTip",
      steadyRegion: { left: "earLeft", right: "earRight" },
    },
  } as const satisfies Record<IAutoMovieMotionHumanDress.Item, IHeadwear>;

  /** An item of {@link HEADWEAR}, or a seat of its own such as a headband's on the brow. */
  export interface IDress extends IDressRow {
    readonly item: IAutoMovieMotionHumanDress.Item | IHeadwear;
  }

  /** Put on anything worn on the head with a supporting contact at the stroke. */
  export function dress(p: IDress): IAutoMovieMotionHumanPlay {
    return headwear(
      "dress",
      p,
      typeof p.item === "string" ? HEADWEAR[p.item] : p.item,
    );
  }

  /** Drive the staged garment's zip from its displayed position to the selected stop. */
  export function wardrobe(p: IZip): IAutoMovieMotionHumanPlay {
    return play(
      "wardrobe",
      {
        phases: [
          { name: "approach", length: p.approach, fixed: true, event: false },
          { name: "zipHeld", length: p.stroke, fixed: true },
          { name: "strokeEnd", length: p.recover, fixed: true },
        ],
        names: { zipHeld: "drive", strokeEnd: "driven", end: "relax" },
      },
      "strokeEnd",
      [
        AutoMovieMotionHumanGrip.drive<string>({
          target: { type: "site", entity: p.prop, site: p.site ?? "zip" },
          effector: { type: "hand", side: p.side, surface: "grip" },
          mechanism: {
            type: "slide",
            along: "x",
            travel: p.kind === "closeZip" ? "forwardStop" : "rest",
          },
          time: "zipHeld",
          holdEnd: "strokeEnd",
          release: "strokeEnd",
          end: "relax",
        }),
      ],
      { free: [p.side] },
      "wardrobe",
    );
  }

  /** Both hands hold a coat up, lay it over someone's shoulders and pat it down. */
  export interface IDrape extends IAutoMovieMotionHumanTemplateParams {
    readonly partner: string;

    /** The coat, laid by its `wear` place and held in {@link hand} as the act opens. */
    readonly coat: IAutoMoviePropRef<"wear">;

    readonly hand: AutoMovieHumanSide;

    /** The place on the coat that the other hand takes, and how it may move there. */
    readonly other: Pick<IAutoMovieMotionHumanCustody.ISupport, "site" | "freedom">;

    /** Where the `wear` place is held over the partner's head. */
    readonly raised: IAutoMovieMotionFrameTarget;

    /** Where it lies on the partner's back. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Metres of the straight last way down and of the hands away from the coat. */
    readonly setback: number;
    readonly retreat: number;

    /** Pats of both palms once the coat lies; none when absent. */
    readonly pats?: IPats;

    /** Seconds until both hands hold, up, down, of the coat steadied, away from it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"gather" | "raise" | "lower" | "steady" | "free" | "withdraw", number>>;

    /** The rest of the body while the coat goes up and lies; still when absent. */
    readonly body?: besides.IBody;
  }

  /** Light strokes of both palms on the shoulders. */
  export interface IPats {
    /** Where each palm pats, +Y out of the cloth. */
    readonly on: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Metres the palms rise between pats. */
    readonly lift: number;

    /** Seconds to the shoulders and of one pat. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "cycle", number>>;
  }

  /**
   * Lay a coat over the shoulders of a partner, from behind them.
   *
   * Both hands hold it at `gathered`, over the head at `raised`, and on the shoulders from
   * `draped` until they let go at `drapedLeft`. The pats begin at `patted`.
   *
   * @param props The coat, its two holds, its two places, the pats and the paces.
   * @returns The play. The partner wears the coat on the chest at the end.
   */
  export function drapeCoatPartner(props: IDrape): IAutoMovieMotionHumanPlay {
    const { partner, coat, hand, other, raised, seat, setback, retreat, pats, pace, body, manner } = props;
    const { clock, operations } = handPhrase({
      beats: [
        cue("gathered", pace.gather), cue("raised", pace.raise), cue("draped", pace.lower), cue("drapedLeft", pace.steady),
        cue("freed", pace.free),
        ...(pats === undefined ? [] : [{
          name: "patted", approach: pats.pace.reach, repeat: { count: pats.count, cycle: pats.pace.cycle },
          hands: SIDES.map((side): IHandPhrase.IHand => ({
            side, fingers: "eased", touch: true, at: pats.on[side],
            to: { type: "offset", of: pats.on[side], transform: { position: { x: 0, y: pats.lift, z: 0 }, rotation: UNTURNED } },
          })),
        }]),
      ],
      retract: pace.withdraw,
    });
    return supportedPlay({
      name: "drapeCoatPartner",
      phases: clock.phases,
      decisive: "draped",
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.entered({
        require: {
          base: "standing",
          held: [{ prop: coat, side: hand }],
          partner: [{ partner }],
        },
      }),
      work: [
        AutoMovieMotionHumanCustody.place<string>({
          prop: coat,
          side: hand,
          via: "wear",
          setback,
          retreat,
          support: {
            ...other,
            side: AutoMovieMotionHumanSide.other(hand),
            start: "gathered",
            end: "drapedLeft",
          },
          stages: [
            {
              type: "goal",
              start: "raised",
              goal: {
                effector: { type: "held", prop: coat, site: "wear" },
                target: raised,
                align: "frame",
              },
            },
          ],
          target: {
            type: "wear",
            on: { type: "link", entity: partner, link: "chest" },
            seat,
          },
          start: "gathered",
          time: "draped",
          holdEnd: "drapedLeft",
          end: "freed",
        }),
        ...operations,
        ...besides({ ...body, reached: "raised", leave: "freed" }),
      ],
    });
  }

  /** The parameters of {@link donSocksGlovesBelt}. */
  export type ISmallWear = ISock | IGloveOn | IGloveOff | IBelt;

  /**
   * A sock drawn over the foot or off it, sitting.
   */
  export interface ISock extends IAutoMovieMotionHumanTemplateParams {
    readonly item: "sock";
    readonly direction: "on" | "off";

    /** The foot. */
    readonly side: AutoMovieHumanSide;

    /** The bend of the trunk over the foot, such as {@link SOCK_BEND}. */
    readonly bent: IAutoMovieMotionHumanPose.IBodyShape;

    /**
     * Where the ankle lies while the hands work, +Y out of the skin that carries it. When
     * absent it lies across the other thigh, half a hand from the knee.
     */
    readonly across?: IAutoMovieMotionFrameTarget;

    /** Hand lengths above the ankle where the cuff ends. */
    readonly cuffHands: number;

    /**
     * The soft sock and the place of its cuff that each hand holds from the first place to
     * the last, such as a cloth whose far end is anchored to the toes and that lies against
     * the foot and the leg. The hands work without it when absent.
     */
    readonly sock?: { readonly prop: string; readonly cuff: Readonly<Record<AutoMovieHumanSide, number>> };

    /**
     * Seconds of the weight off the foot, of the hands to the first place, of the cuff held
     * open there, to the heel, on from it, of the hands back and of the foot down. Each is
     * longer than 0.
     */
    readonly pace: Readonly<Record<"shift" | "reach" | "open" | "heel" | "draw" | "withdraw" | "lower", number>>;
  }

  /** A glove held by its cuff in the other hand and pulled on. */
  export interface IGloveOn extends IGlove {
    readonly direction: "on";

    readonly glove: IAutoMoviePropRef<"wear">;

    /** Where the wrist of the glove, its `wear` place with +Y toward the fingers, lies on the hand. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Metres of the straight way over the fingers. */
    readonly pull: number;

    /**
     * The other index presses the glove down at the base of the index, the middle and the ring
     * finger. `place` lies from the joint of each, and `seconds`, longer than 0, is the way to
     * each. Not pressed when absent.
     */
    readonly press?: { readonly place: Omit<IHandPlace, "from">; readonly seconds: number };

    /** Seconds of the hand forward, of the glove over it, of the cuff let go and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"present" | "pull" | "free" | "withdraw", number>>;
  }

  /** A worn glove pulled off by the tip of its middle finger and laid down. */
  export interface IGloveOff extends IGlove {
    readonly direction: "off";

    readonly glove: IAutoMoviePropRef<"wear" | "middleTipPull">;

    /** Where its `wear` place is clear of the fingers. */
    readonly clear: IAutoMovieMotionFrameTarget;

    /** Where the glove goes. */
    readonly down: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds of the hand forward, to its fingertip, of the pull, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"present" | "reach" | "pull" | "place" | "withdraw", number>>;
  }

  /**
   * A belt passed round the waist and buckled, or the reverse.
   */
  export interface IBelt extends IAutoMovieMotionHumanTemplateParams {
    readonly item: "belt";
    readonly direction: "on" | "off";

    /** The hand that leads the tongue behind the back. */
    readonly hand: AutoMovieHumanSide;

    /** The places of the hands that differ from {@link WAIST}, such as the buckle of a worn belt. */
    readonly waist?: Partial<IWaist>;

    /**
     * The soft strap, such as a cord whose buckle end is anchored to the front of the hips,
     * and the two places at its tongue that `hand` and then the other hand hold. They change
     * over behind the back. The hands work without it when absent.
     *
     * The strap hangs by its anchors once the hands let go.
     *
     * @todo Waits for an anchor of a soft thing that begins at an instant of an act. Then the
     *   buckled tongue stays in the buckle.
     */
    readonly strap?: { readonly prop: string; readonly tongue: Readonly<Record<"hand" | "other", number>> };

    /** Seconds to the hip, behind the back, round to the front, of each work at the buckle and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "behind" | "around" | "fasten" | "withdraw", number>>;
  }

  /**
   * Put on or take off a sock, a glove or a belt.
   *
   * | Item | Instants of `on` |
   * | --- | --- |
   * | sock | `footOff`, `atToes`, `atHeel`, `atShin`, `handsBack`, `footDown` |
   * | glove | `shown`, `gloveWorn`, `gloveFree`, and `webIndex`, `webMiddle`, `webRing` where pressed |
   * | belt | `atHip`, `behindBack`, `atFront`, `threaded`, `pinned`, `tucked` |
   *
   * With `off` the places of a sock and a belt come in the reverse order, and a glove is held
   * by the fingertip at `gloveTaken`, off at `gloveOff` and down at `glovePlaced`.
   *
   * @param props The item, the side, the way and the paces.
   * @returns The play. A sock needs a seat.
   */
  export function donSocksGlovesBelt(
    props: ISmallWear,
  ): IAutoMovieMotionHumanPlay {
    switch (props.item) {
      case "sock":
        return socked(props);
      case "belt":
        return belted(props);
      case "glove":
        return props.direction === "on" ? gloved(props) : ungloved(props);
    }
  }

  function headwear(
    name: string,
    p: IDressRow,
    binding: IHeadwear,
  ): IAutoMovieMotionHumanPlay {
    const { prop, hand, manner, setback, retreat } = p;
    return play(
      name,
      {
        phases: [
          { name: "approach", length: p.approach, event: false },
          { name: "ready", length: p.stroke },
          { name: "stroke", length: p.hold, still: true },
          { name: "relax", length: p.recover },
        ],
        names: { ready: "strokeStart" },
        ...(manner === undefined ? {} : { manner }),
      },
      "stroke",
      [
        held(prop, hand, (side) =>
          AutoMovieMotionHumanCustody.place<string>({
            prop,
            side,
            setback,
            retreat,
            via: "wear",
            target: { type: "wear", on: { type: "site", site: binding.site } },
            start: "start",
            time: "stroke",
            end: "end",
            stages: [
              {
                type: "goal",
                start: "ready",
                goal: {
                  effector: { type: "held", prop, site: "wear" },
                  target: p.ready,
                  align: "frame",
                },
              },
            ],
          }),
        ),
        held(prop, hand, (lead) => {
          const side = lead === "left" ? "right" : "left";
          return AutoMovieMotionHumanReach.arm<string>({
            side,
            back: "end",
            stages: [
              {
                type: "goal",
                start: "stroke",
                end: "relax",
                touch: true,
                goal: {
                  effector: {
                    type: "hand",
                    side,
                    surface: binding.steadySurface,
                  },
                  target: { type: "site", site: binding.steadyRegion[side] },
                  align: "contact",
                },
              },
            ],
          });
        }),
      ],
      { held: [{ prop, ...(hand === undefined ? {} : { side: hand }) }] },
      "dress",
    );
  }

  interface IGlove extends IAutoMovieMotionHumanTemplateParams {
    readonly item: "glove";

    /** The hand that wears it. */
    readonly side: AutoMovieHumanSide;

    /** Where that hand is held, flat, before the body. */
    readonly shown: IHandPlace;
  }

  /** The trunk over a foot that lies across the other thigh. The degrees are an authored choice. */
  export const SOCK_BEND = {
    pitch: 30,
    joints: {},
  } as const satisfies ISock["bent"];

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
  const UNTURNED = { x: 0, y: 0, z: 0, w: 1 } as const;

  /** The places of the hands about the waist. */
  export interface IWaist {
    /** The strap at the hip of the leading hand, and the change of hands behind the back. */
    readonly hip: IHandPlace;
    readonly back: IHandPlace;

    /** The buckle, such as a frame of the belt that is worn. */
    readonly front: IHandPlace;

    /**
     * How far beside the buckle a hand is, in shoulder half-widths to its own side: free,
     * and with the tongue as it is brought, threaded and tucked.
     */
    readonly beside: Readonly<Record<"free" | "brought" | "threaded" | "tucked", number>>;
  }

  /** An instant of a phrase at which no hand of it arrives. */
  function cue(name: string, approach: number): IHandPhrase.IBeat {
    return { name, approach, hands: [] };
  }

  function socked(props: ISock): IAutoMovieMotionHumanPlay {
    const { direction, side, bent, cuffHands, sock, pace, manner } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const across: IAutoMovieMotionFrameTarget = props.across ?? {
      type: "place", name: "segmentSkin", bone: `${other}UpperLeg`, child: `${other}LowerLeg`, inset: 0.5, outward: { x: 0, y: 0, z: 1 },
    };
    /** The pads of both hands on the two sides of the foot or the leg. */
    const around = (
      bone: "Foot" | "LowerLeg",
      child: "Toes" | "Foot",
      inset: number,
    ): readonly IHandPhrase.IHand[] =>
      SIDES.map((hand) => ({
        side: hand,
        surface: "indexPad",
        fingers: "eased",
        touch: true,
        at: {
          type: "place",
          name: "segmentSkin",
          bone: `${side}${bone}`,
          child: `${side}${child}`,
          inset,
          outward: { x: hand === "left" ? 1 : -1, y: 0, z: 0 },
        },
      }));
    const toes: IHandPhrase.IBeat = {
      name: "atToes",
      hands: around("Foot", "Toes", 0),
    };
    const heel: IHandPhrase.IBeat = {
      name: "atHeel",
      approach: pace.heel,
      hands: around("LowerLeg", "Foot", 0),
    };
    const shin: IHandPhrase.IBeat = {
      name: "atShin",
      hands: around("LowerLeg", "Foot", cuffHands),
    };
    const [first, last] = direction === "on" ? [toes, shin] : [shin, toes];
    const { clock, operations } = ledPhrase(
      {
        beats: [
          cue("footOff", pace.shift),
          { ...first, approach: pace.reach, hold: pace.open },
          heel,
          { ...last, approach: pace.draw },
        ],
        retract: pace.withdraw,
        back: "handsBack",
      },
      sock === undefined
        ? []
        : SIDES.map((hand) => ({
            side: hand,
            prop: sock.prop,
            particle: sock.cuff[hand],
            from: first.name,
            to: last.name,
          })),
    );
    const foot = { type: "foot", side } as const;
    return supportedPlay({
      name: "donSocksGlovesBelt",
      decisive: last.name,
      ...(manner === undefined ? {} : { manner }),
      phases: [
        ...clock.phases,
        { name: "handsBack", length: pace.lower },
        { name: "footDown", length: pace.shift },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [
          { effector: { type: "pelvis", point: "seat" } },
          { effector: { type: "foot", side: other } },
          { effector: foot, end: "footOff" },
          { effector: foot, start: "footDown" },
        ],
        keys: [
          { time: first.name, posture: bent, stop: true },
          { time: last.name, posture: bent, stop: true },
          { time: "end", posture: "entered", stop: true },
        ],
        ends: "seated",
      }),
      work: [
        AutoMovieMotionHumanReach.leg<string>({
          side,
          start: "footOff",
          back: "footDown",
          stages: [
            {
              type: "goal",
              start: first.name,
              end: "handsBack",
              goal: {
                effector: { type: "shin", side, at: 1 },
                target: across,
                align: "contact",
              },
            },
          ],
        }),
        ...operations,
      ],
    });
  }

  function gloved(props: IGloveOn): IAutoMovieMotionHumanPlay {
    const { side, shown, glove, seat, pull, press, pace, manner } = props;
    const hand: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const { clock, operations } = handPhrase({
      beats: [
        { name: "shown", approach: pace.present, hands: [{ side, fingers: "saluteFlat", at: shown }] },
        cue("gloveWorn", pace.pull), cue("gloveFree", pace.free),
        ...(press === undefined ? [] : (["Index", "Middle", "Ring"] as const).map((
          digit,
        ): IHandPhrase.IBeat => ({
          name: `web${digit}`, approach: press.seconds,
          hands: [{
            side: hand, surface: "indexPad", fingers: "count1", touch: true,
            at: { ...press.place, from: { frame: { type: "link", link: `${side}${digit}Proximal` } } },
          }],
        }))),
      ],
      retract: pace.withdraw,
    });
    return supportedPlay({
      name: "donSocksGlovesBelt",
      decisive: "gloveWorn",
      phases: clock.phases,
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.entered({
        require: { held: [{ prop: glove, side: hand }], free: [side] },
      }),
      work: [
        AutoMovieMotionHumanCustody.place<string>({
          prop: glove,
          side: hand,
          via: "wear",
          setback: pull,
          start: "start",
          time: "gloveWorn",
          end: "gloveFree",
          target: {
            type: "wear",
            on: { type: "link", link: `${side}Hand` },
            seat,
          },
        }),
        ...operations,
      ],
    });
  }

  function ungloved(props: IGloveOff): IAutoMovieMotionHumanPlay {
    const { side, shown, glove, clear, down, pace, manner } = props;
    return workPlay({
      name: "donSocksGlovesBelt",
      decisive: "gloveOff",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [{ name: "start", length: pace.present }],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side,
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "shown",
                  end: "glovePlaced",
                  goal: {
                    effector: { type: "hand", side, surface: "palm" },
                    target: handPlace(side, shown),
                    align: "frame",
                  },
                },
              ],
            }),
          ],
        },
        handledBeat(
          {
            name: "glove",
            prop: glove,
            hand: AutoMovieMotionHumanSide.other(side),
            start: { type: "taken", grip: "middleTipPull", reach: pace.reach },
            stops: [
              {
                name: "gloveOff",
                seconds: pace.pull,
                move: { type: "at", site: "wear", target: clear },
              },
            ],
            place: {
              target: down,
              seconds: pace.place,
              withdraw: pace.withdraw,
            },
          },
          "shown",
          "end",
        ),
      ],
    });
  }

  /** The waist of the performer with the buckle in the middle. The numbers are authored choices. */
  export const WAIST = {
    hip: {
      from: { side: "hip" },
      out: 0.2,
      fingers: { x: 0, y: -0.7, z: -0.7 },
      palm: { x: -1, y: 0, z: 0 },
    },
    back: {
      from: { region: "lowerBack" },
      out: 0.1,
      ahead: -0.12,
      fingers: { x: -1, y: 0, z: 0 },
      palm: { x: 0, y: 0, z: 1 },
    },
    front: {
      from: { region: "abdomen" },
      up: -0.35,
      ahead: 0.15,
      fingers: { x: -0.7, y: 0, z: 0.7 },
      palm: { x: 0, y: 0, z: -1 },
    },
    beside: { free: 0.1, brought: 0.3, threaded: 0.5, tucked: 0.7 },
  } as const satisfies IWaist;

  /** The parameters of {@link donBackpackOrBag}. */
  export type ICarriedBag = IBackpackOn | IBackpackOff | IShoulderBagOn | IShoulderBagOff;

  /** A pack in the hand that does not lead, held by its `handle` and swung onto the back. */
  export interface IBackpackOn extends IBackpack {
    readonly direction: "on";

    readonly bag: IAutoMoviePropRef<"handle" | "wearBack" | "leftStrap" | "rightStrap">;

    /** Where the pack is on its way, its back panel's place beside or behind the leading shoulder. */
    readonly swung: IAutoMovieMotionFrameTarget;

    /** Where its back panel lies, +Y into the wearer's back. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Metres of the straight last way forward onto the back. */
    readonly setback: number;

    /** Degrees both shoulders rise to settle it; not at all when absent. */
    readonly shrugDegrees?: number;

    /** Degrees the trunk leans ahead under the load from then on until the end; upright when absent. */
    readonly leanDegrees?: number;

    /**
     * Seconds of the swing, onto the back, to a strap, through it, of the handle let go, of
     * the shrug, of the hands to both straps, of the hold there and back. Each is longer
     * than 0.
     */
    readonly pace: Readonly<Record<"swing" | "seat" | "reach" | "thread" | "free" | "settle" | "grip" | "hold" | "withdraw", number>>;
  }

  /** A worn pack taken off by the hand that did not lead. */
  export interface IBackpackOff extends IBackpack {
    readonly direction: "off";

    readonly bag: IAutoMoviePropRef<"handle" | "wearBack">;

    /** Where its back panel's place is clear of the arm. */
    readonly swung: IAutoMovieMotionFrameTarget;

    /** Where the pack goes. */
    readonly down: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to a strap, out of it, to the handle, of the swing, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "thread" | "grip" | "swing" | "place" | "withdraw", number>>;
  }

  /** A bag held by its strap and hung on the body. */
  export interface IShoulderBagOn extends IShoulderBag {
    readonly direction: "on";

    /** Where the strap's top lies on the shoulder. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Metres of the straight last way down. */
    readonly setback: number;

    /** Seconds up, down onto the shoulder and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"raise" | "lower" | "withdraw", number>>;
  }

  /** A worn bag taken off by its strap. */
  export interface IShoulderBagOff extends IShoulderBag {
    readonly direction: "off";

    /** Where the bag goes. */
    readonly down: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to the strap, up, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "raise" | "place" | "withdraw", number>>;
  }

  /**
   * Put on or take off a backpack or a bag with a strap.
   *
   * A backpack on publishes `swung`, `packWorn`, `leadOpening`, `leadThrough`, `handleLeft`,
   * `otherOpening`, `otherThrough`, `settled` and `strapsHeld`; off, `otherOpening`,
   * `otherThrough`, `bagTaken`, `leadOpening`, `leadThrough`, `swung` and `bagPlaced`. A bag
   * with a strap publishes `strapOver` and `bagPlaced`, and off `bagTaken` before them.
   *
   * @param props The bag, how it is worn, its places and the paces.
   * @returns The play.
   */
  export function donBackpackOrBag(
    props: ICarriedBag,
  ): IAutoMovieMotionHumanPlay {
    if (props.style !== "backpack") return hung(props);
    return props.direction === "on" ? shouldered(props) : unshouldered(props);
  }

  function belted(props: IBelt): IAutoMovieMotionHumanPlay {
    const { direction, hand, strap, pace, manner } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const pinch = (
      side: AutoMovieHumanSide,
      at: IHandPlace,
    ): IHandPhrase.IHand => ({
      side,
      surface: "indexPad",
      fingers: "eased",
      at,
    });
    const { hip, back, front, beside }: IWaist = { ...WAIST, ...props.waist };
    /** Before the buckle, this far to the hand's own side. */
    const buckle = (side: AutoMovieHumanSide, out: number): IHandPhrase.IHand => pinch(
      side,
      { ...front, out: (front.out ?? 0) + out },
    );
    const steps: readonly IHandPhrase.IBeat[] = [
      {
        name: "atHip",
        hands: [pinch(hand, hip), buckle(other, beside.free)],
      },
      // The tongue goes from one hand to the other behind the back.
      { name: "behindBack", hands: [pinch(hand, back), pinch(other, back)] },
      { name: "atFront", hands: [buckle(hand, beside.free), buckle(other, beside.brought)] },
      { name: "threaded", hands: [buckle(other, beside.threaded)] },
      { name: "pinned", hands: [buckle(hand, 0)] },
      { name: "tucked", hands: [buckle(other, beside.tucked)] },
    ];
    /** Seconds of the ways between two places, in the order of `on`. */
    const ways: readonly number[] = [
      pace.behind,
      pace.around,
      pace.fasten,
      pace.fasten,
      pace.fasten,
    ];
    const order = <T>(row: readonly T[]): readonly T[] => direction === "on"
      ? row
      : [...row].reverse();
    const approach: readonly number[] = [pace.reach, ...order(ways)];
    /** The leading hand has the tongue on its side of the back, the other one from there on. */
    const leads: readonly ledPhrase.ILead[] = strap === undefined ? [] : ([
      { side: hand, particle: strap.tongue.hand, ends: ["atHip", "behindBack"] },
      { side: other, particle: strap.tongue.other, ends: ["behindBack", "tucked"] },
    ] as const).map(({ side, particle, ends }) => {
      const [from, to] = order(ends);
      return { side, prop: strap.prop, particle, from: from!, to: to! };
    });
    const phrase = ledPhrase(
      {
        beats: order(steps).map((step, i) => ({
          ...step,
          approach: approach[i]!,
        })),
        retract: pace.withdraw,
        ...(manner === undefined ? {} : { manner }),
      },
      leads,
    );
    return gesturePlay(
      "donSocksGlovesBelt",
      phrase,
      direction === "on" ? "pinned" : "threaded",
      [],
    );
  }

  interface IBackpack extends IAutoMovieMotionHumanTemplateParams {
    readonly style: "backpack";

    /** The arm that goes through its strap first, and comes out last. */
    readonly lead: AutoMovieHumanSide;

    /** The openings between the back and each strap, sites of the pack. */
    readonly openings: Readonly<Record<AutoMovieHumanSide, string>>;
  }

  interface IShoulderBag extends IAutoMovieMotionHumanTemplateParams {
    /** On the shoulder of its own side, or over the head and across the body. */
    readonly style: "shoulder" | "crossbody";

    /** The shoulder that carries the strap. */
    readonly shoulder: AutoMovieHumanSide;

    /** The hand that moves the strap. */
    readonly hand: AutoMovieHumanSide;

    readonly bag: IAutoMoviePropRef<"strap">;

    /** The strap's top on the way, such as over the head for a bag across the body. */
    readonly over: IAutoMovieMotionFrameTarget;
  }

  function hung(
    props: IShoulderBagOn | IShoulderBagOff,
  ): IAutoMovieMotionHumanPlay {
    const { shoulder, hand, bag, over, pace, manner } = props;
    const up = {
      name: "strapOver",
      seconds: pace.raise,
      move: { type: "at", site: "strap", target: over },
    } as const;
    return workPlay({
      name: "donBackpackOrBag", decisive: "bagPlaced", ...(manner === undefined ? {} : { manner }),
      beats: [handledBeat({
        name: "bag", prop: bag, hand, stops: [up],
        ...(props.direction === "on" ? {
          start: { type: "held" },
          place: {
            target: { type: "wear", on: { type: "site", site: sided("shoulder", shoulder) }, seat: props.seat }, via: "strap",
            seconds: props.pace.lower, setback: props.setback, withdraw: pace.withdraw,
          },
        } : {
          start: { type: "taken", grip: "strap", reach: props.pace.reach },
          place: { target: props.down, seconds: props.pace.place, withdraw: pace.withdraw },
        }),
      }, "start", "end")],
    });
  }

  function strapped(
    { bag, openings }: Pick<ICarriedBag & IBackpack, "bag" | "openings">, side: AutoMovieHumanSide, direction: "on" | "off",
    stem: "lead" | "other",
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanReach.thread<string>({
      garment: bag,
      limb: `${side}Arm`,
      opening: openings[side],
      direction,
      times: { opening: `${stem}Opening`, clear: `${stem}Through` },
    });
  }

  function shouldered(props: IBackpackOn): IAutoMovieMotionHumanPlay {
    const { bag, lead, swung, seat, setback, shrugDegrees, leanDegrees, pace, manner } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
    const { clock, operations } = handPhrase({
      beats: [
        cue("swung", pace.swing),
        cue("packWorn", pace.seat),
        cue("leadOpening", pace.reach),
        cue("leadThrough", pace.thread),
        cue("handleLeft", pace.free),
        cue("otherOpening", pace.reach),
        cue("otherThrough", pace.thread),
        cue("settled", pace.settle),
        {
          name: "strapsHeld",
          approach: pace.grip,
          hold: pace.hold,
          hands: SIDES.map((side) => ({
            side,
            surface: "grip",
            fingers: "fist",
            touch: true,
            at: { type: "site", entity: bag, site: `${side}Strap` },
          })),
        },
      ],
      retract: pace.withdraw,
    });
    return supportedPlay({
      name: "donBackpackOrBag", decisive: "packWorn", phases: clock.phases, ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.entered({ require: { held: [{ prop: bag, side: other }], free: [lead] } }),
      work: [
        AutoMovieMotionHumanCustody.place<string>({
          prop: bag, side: other, via: "wearBack", setback, approach: { x: 0, y: 1, z: 0 },
          stages: [{
            type: "goal", start: "swung", goal: { effector: { type: "held", prop: bag, site: "wearBack" }, target: swung, align: "frame" },
          }],
          target: { type: "wear", on: { type: "link", link: "chest" }, seat },
          start: "start", time: "packWorn", holdEnd: "leadThrough", end: "handleLeft",
        }),
        strapped(props, lead, "on", "lead"), strapped(props, other, "on", "other"),
        ...(shrugDegrees === undefined ? [] : besides({
          start: "otherThrough", reached: "settled", leave: "settled", end: "strapsHeld",
          angles: { leftShoulder: [0, shrugDegrees, 0], rightShoulder: [0, shrugDegrees, 0] },
        })),
        ...(leanDegrees === undefined ? [] : besides({ start: "swung", reached: "packWorn", leave: "end", lean: leanDegrees })),
        ...operations,
      ],
    });
  }

  function unshouldered(props: IBackpackOff): IAutoMovieMotionHumanPlay {
    const { bag, lead, swung, down, pace, manner } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
    return workPlay({
      name: "donBackpackOrBag",
      decisive: "leadThrough",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            { name: "start", length: pace.reach },
            { name: "otherOpening", length: pace.thread },
          ],
          operations: [
            strapped(props, other, "off", "other"),
            strapped(props, lead, "off", "lead"),
          ],
        },
        {
          phases: [
            { name: "otherThrough", length: pace.grip },
            { name: "bagTaken", length: pace.reach },
            { name: "leadOpening", length: pace.thread },
            { name: "leadThrough", length: pace.swing },
            { name: "swung", length: pace.place },
            { name: "bagPlaced", length: pace.withdraw },
          ],
          operations: [
            AutoMovieMotionHumanGrip.on<string>({
              target: { type: "site", entity: bag, site: "handle" },
              side: other,
              start: "otherThrough",
              time: "bagTaken",
              release: "bagPlaced",
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "swung",
                  goal: {
                    effector: { type: "held", prop: bag, site: "wearBack" },
                    target: swung,
                    align: "frame",
                  },
                },
              ],
              place: { target: down },
            }),
          ],
        },
      ],
    });
  }
}
