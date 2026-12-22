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
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieMotionHumanTipHat,
  IAutoMovieMotionHumanWardrobeJacket,
  IAutoMovieMotionHumanWardrobeSide,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Put on headwear, pass a sleeve or shoe, and work a staged zip. */
export namespace AutoMovieMotionHumanWardrobe {
  function play(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    decisive: string,
    work: readonly IAutoMovieMotionHumanOperand[],
    require: IAutoMovieMotionHumanBase.IEntryRequirement,
    family?: "dress" | "wardrobe",
  ): IAutoMovieMotionHumanPlay {
    const release = [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 }] as const;
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: { require } },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: {
          decisive,
          ...(family === undefined ? {} : { family }),
          interrupts: family === "dress" ? { stand: release, walk: release } : { any: release },
        },
      },
      binding: { timing, groups: { work } },
    };
  }

  /** The authored placement and the placing hand's withdrawal. */
  export interface IPlacement {
    /** Final approach distance in metres. */
    setback: number;
    /** Straight withdrawal distance in metres. */
    retreat: number;
  }

  /** A held jacket and its measured collar frame on the wearer. */
  export interface IJacket extends Omit<IAutoMovieMotionHumanWardrobeJacket, "kind">, IPlacement {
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
  export interface IJacketSeat<Instant extends string = string>
    extends IJacket {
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
    function place(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant> {
      return AutoMovieMotionHumanCustody.place<Instant>({
        prop, side, via: "wear", target: { type: "wear", on: { type: "link", link: "chest" }, seat },
        setback, retreat, start, time: worn, end,
      });
    }
    return hand === undefined
      ? { type: "sided", by: { type: "holder", prop }, left: place("left"), right: place("right") }
      : place(hand);
  }

  /** Seat the jacket at the collar before either sleeve passage. */
  export function jacketOn(p: IJacketOn): IAutoMovieMotionHumanPlay {
    return play("jacketOn", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "jacketWorn", length: p.recover, fixed: true },
      ],
      names: { end: "relax" },
    }, "jacketWorn", [
      prepareJacketSeat<string>({ ...p, start: "start", worn: "jacketWorn", end: "relax" }),
    ], { held: [{ prop: p.prop, ...(p.hand === undefined ? {} : { side: p.hand }) }] });
  }

  /** Duration in seconds of the approach and the return. */
  export interface IVisit {
    approach: number;
    recover: number;
  }

  /** A placement on another wearer, with the hold in seconds. */
  export interface IPartner extends Omit<IAutoMovieMotionHumanDressPartner, "hold">, IVisit, IPlacement {
    hold: number;
  }

  function held(
    prop: string,
    side: AutoMovieHumanSide | undefined,
    declare: (hand: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanOperand {
    return side === undefined
      ? { type: "sided", by: { type: "holder", prop }, left: declare("left"), right: declare("right") }
      : declare(side);
  }

  function partnerPlacement(p: IPartner, bond?: IAutoMovieMotionHumanCustody.IBond): IAutoMovieMotionHumanPlay {
    const { prop, partner, region, point, setback, retreat } = p;
    return play(bond === undefined ? "dressPartner" : "bindPartner", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "placed", length: p.hold, fixed: true },
        { name: "stroke", length: p.recover, fixed: true },
      ],
      names: { end: "relax" },
    }, "stroke", [
      held(prop, p.side, (side) => AutoMovieMotionHumanCustody.place<string>({
        prop, side, setback, retreat, start: "start", time: "placed", holdEnd: "stroke", end: "relax",
        target: { type: "wear", on: { type: "site", entity: partner, site: region } },
        ...(point === undefined ? {} : { via: point }),
        ...(bond === undefined ? {} : { bond }),
      })),
    ], { held: [{ prop }], partner: [{ partner }] });
  }

  /** Bind the worn restraint to the second frame with the authored slack in metres. */
  export function bindPartner(p: IPartner & { bond: IAutoMovieMotionHumanCustody.IBond }): IAutoMovieMotionHumanPlay {
    return partnerPlacement(p, p.bond);
  }

  /** Hold the jacket on the partner's collar until they take its weight. */
  export function coatPartner(p: IAutoMovieMotionHumanCoatPartner & IJacketOn): IAutoMovieMotionHumanPlay {
    const { prop, partner, seat, setback, retreat } = p;
    return play("coatPartner", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "collarReady", length: p.hold, fixed: true },
        { name: "jacketWorn", length: p.recover, fixed: true },
      ],
      names: { end: "relax" },
    }, "jacketWorn", [
      held(prop, p.hand, (side) => AutoMovieMotionHumanCustody.place<string>({
        prop, side, via: "wear", setback, retreat,
        target: { type: "wear", on: { type: "link", entity: partner, link: "chest" }, seat },
        start: "start", time: "collarReady", holdEnd: "jacketWorn", end: "relax",
      })),
    ], { held: [{ prop }], partner: [{ partner }] });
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
        side, back: "end",
        stages: [{
          type: "goal", start: "ready", end: "relax",
          goal: { effector: { type: "hand", side, surface: "palm" }, target: p.target, align: "frame" },
        }],
      });
    }
    return play("presentHand", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "ready", length: p.hold, fixed: true },
        { name: "relax", length: p.recover, fixed: true },
      ],
    }, "ready", [p.side === undefined ? {
      type: "sided", by: { type: "dominant", limb: "hand", other: true },
      left: present("left"), right: present("right"),
    } : present(p.side)], p.side === undefined ? {} : { free: [p.side] });
  }

  /** Align the ring just beyond the fingertip and support the forearm from below. */
  export interface IRing extends Required<IAutoMovieMotionHumanSlipRing>, IVisit, IPlacement {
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
    const digit = { index: "Index", middle: "Middle", ring: "Ring", little: "Little" }[p.finger];
    const on = { type: "segment", entity, share, link: `${hand}${digit}Proximal` } as const;
    return play("slipRing", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "supported", length: p.align, fixed: true },
        { name: "ready", length: p.stroke, fixed: true },
        { name: "strokeEnd", length: p.withdraw, fixed: true },
        { name: "relax", length: p.recover, fixed: true },
      ],
    }, "strokeEnd", [
      AutoMovieMotionHumanReach.arm<string>({
        side: other, back: "end",
        stages: [{
          type: "goal", start: "supported", end: "relax",
          goal: {
            effector: { type: "hand", side: other, surface: "palm" }, align: "contact",
            target: { type: "segment", entity, link: `${hand}LowerArm`, share: p.supportShare, face: "down" },
          },
        }],
      }),
      AutoMovieMotionHumanCustody.place<string>({
        prop, side, via: "wear", setback, retreat, start: "supported", time: "strokeEnd", end: "relax",
        stages: [{
          type: "goal", start: "ready",
          goal: { effector: { type: "held", prop, site: "wear" }, target: p.ready, align: "frame" },
        }],
        target: { type: "wear", on, seat: {
          type: "aimed", at: on,
          toward: { type: "link", entity, link: `${hand}${digit}Distal` },
          roll: { type: "link", entity, link: `${hand}Hand` },
        } },
      }),
    ], { held: [{ prop, side }], free: [other], partner: [{ partner: entity }] });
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
    return play("tipHat", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "strokeStart", length: p.lift, fixed: true },
        { name: "stroke", length: p.lower, fixed: true },
        { name: "strokeEnd", length: p.recover, fixed: true },
      ],
      names: { end: "relax" },
    }, "stroke", [
      AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: prop, site: p.brim }, side,
        time: "strokeStart", release: "strokeEnd", back: "relax",
        stages: [{
          type: "goal", start: "stroke",
          goal: { effector: { type: "held", prop, site: "wear" }, target: p.lifted, align: "frame" },
        }],
        place: { via: "wear", target: { type: "wear", on: { type: "site", site: "crown" }, seat: p.seat } },
      }),
    ], { free: [side] });
  }

  /** The prop's wear frame before the final approach, with times in seconds. */
  export interface IDressRow extends Omit<IAutoMovieMotionHumanDress.IParams, "item">, IVisit, IPlacement {
    ready: IAutoMovieMotionFrameTarget;
    stroke: number;
    /** Seconds steadying the seated item before the hands return. */
    hold: number;
  }

  /** Seat a held hat at the crown with the opposite palm at the temple. */
  export function dressHat(p: IDressRow): IAutoMovieMotionHumanPlay {
    return headwear("dressHat", p, HAT_BINDING);
  }

  /** Seat held glasses on the bridge while the other index finger steadies the ear. */
  export function dressGlasses(p: IDressRow): IAutoMovieMotionHumanPlay {
    return headwear("dressGlasses", p, GLASSES_BINDING);
  }

  /** Staged zipper timings in seconds. */
  export interface IZip extends Omit<IAutoMovieMotionHumanWardrobeSide, "kind" | "held">, IVisit {
    kind: "closeZip" | "openZip";
    stroke: number;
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

  function overHead(p: IHelmet | IPlaceOverHead): IAutoMovieMotionHumanPlay {
    const times = { lifted: "lifted", placed: "placed", release: "release" };
    const { prop, lift, lower, seat, recover } = p;
    const loop = "partner" in p;
    const grip = loop && p.side !== undefined ? { prop, side: p.side } : { prop };
    return play(loop ? "placeOverHead" : "dressHelmet", {
      phases: [
        { name: "lift", length: lift, fixed: true, event: false },
        { name: "lifted", length: lower, fixed: true },
        { name: "placed", length: seat, fixed: true },
        { name: "release", length: recover, fixed: true },
      ],
      names: { end: "relax" },
    }, "release", [
      AutoMovieMotionHumanReach.overHead<string>(loop
        ? { type: "neckLoop", ...grip, partner: p.partner, times }
        : { prop, wear: "wear", direction: "on", times }),
    ], { held: [grip] });
  }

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
  }

  /** Pass an arm through a sleeve or a seated foot through a held shoe. */
  export function thread(p: IThread): IAutoMovieMotionHumanPlay {
    const { side, prop, kind } = p;
    const sleeve = kind === "sleeveIn" || kind === "sleeveOut";
    const on = kind === "sleeveIn" || kind === "footwearOn";
    const opening = sleeve ? "sleeveOpening" : "footwearOpening";
    const clear = sleeve ? "sleeveClear" : on ? "footwearWorn" : "footwearClear";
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
        opening: sleeve ? `${side}SleeveOpening` : "opening",
        ...(sleeve ? {} : { held: {
          hand, site: on ? "hold" : hand === "left" ? "heelLeft" : "heelRight",
        } }),
      }),
    ], sleeve ? { free: [side] } : {
      base: "seated", planted: [hand],
      ...(on ? { held: [{ prop, side: hand }] } : { free: [hand] }),
    });
  }

  interface IHeadwearBinding {
    readonly site: AutoMovieHumanoidRegion;
    readonly steadySurface: "palm" | "indexTip";
    readonly steadyRegion: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>;
  }

  const HAT_BINDING: IHeadwearBinding = {
    site: "crown",
    steadySurface: "palm",
    steadyRegion: { left: "templeLeft", right: "templeRight" },
  };

  const GLASSES_BINDING: IHeadwearBinding = {
    site: "noseBridge",
    steadySurface: "indexTip",
    steadyRegion: { left: "earLeft", right: "earRight" },
  };

  /** Put on the selected headwear with a supporting contact at the stroke. */
  export function dress(p: IDressRow & IAutoMovieMotionHumanDress.IParams): IAutoMovieMotionHumanPlay {
    return headwear("dress", p, p.item === "hat" ? HAT_BINDING : GLASSES_BINDING);
  }

  function headwear(name: string, p: IDressRow, binding: IHeadwearBinding): IAutoMovieMotionHumanPlay {
    const { prop, hand, manner, setback, retreat } = p;
    return play(name, {
      phases: [
        { name: "approach", length: p.approach, event: false },
        { name: "ready", length: p.stroke },
        { name: "stroke", length: p.hold, still: true },
        { name: "relax", length: p.recover },
      ],
      names: { ready: "strokeStart" },
      ...(manner === undefined ? {} : { manner }),
    }, "stroke", [
      held(prop, hand, (side) => AutoMovieMotionHumanCustody.place<string>({
        prop, side, setback, retreat, via: "wear",
        target: { type: "wear", on: { type: "site", site: binding.site } },
        start: "start", time: "stroke", end: "end",
        stages: [{
          type: "goal", start: "ready",
          goal: { effector: { type: "held", prop, site: "wear" }, target: p.ready, align: "frame" },
        }],
      })),
      held(prop, hand, (lead) => {
        const side = lead === "left" ? "right" : "left";
        return AutoMovieMotionHumanReach.arm<string>({
          side, back: "end",
          stages: [{
            type: "goal", start: "stroke", end: "relax", touch: true,
            goal: {
              effector: { type: "hand", side, surface: binding.steadySurface },
              target: { type: "site", site: binding.steadyRegion[side] }, align: "contact",
            },
          }],
        });
      }),
    ], { held: [{ prop, ...(hand === undefined ? {} : { side: hand }) }] }, "dress");
  }

  /** Drive the staged garment's zip from its displayed position to the selected stop. */
  export function wardrobe(p: IZip): IAutoMovieMotionHumanPlay {
    return play("wardrobe", {
      phases: [
        { name: "approach", length: p.approach, fixed: true, event: false },
        { name: "zipHeld", length: p.stroke, fixed: true },
        { name: "strokeEnd", length: p.recover, fixed: true },
      ],
      names: { zipHeld: "drive", strokeEnd: "driven", end: "relax" },
    }, "strokeEnd", [
      AutoMovieMotionHumanGrip.drive<string>({
        target: { type: "site", entity: p.prop, site: "zip" },
        effector: { type: "hand", side: p.side, surface: "grip" },
        mechanism: { type: "slide", along: "x", travel: p.kind === "closeZip" ? "forwardStop" : "rest" },
        time: "zipHeld", holdEnd: "strokeEnd", release: "strokeEnd", end: "relax",
      }),
    ], { free: [p.side] }, "wardrobe");
  }
}
