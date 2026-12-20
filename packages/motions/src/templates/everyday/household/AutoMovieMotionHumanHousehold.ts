import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHandSequenceContact,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Household actions on the performer's entered supports. */
export namespace AutoMovieMotionHumanHousehold {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  function action(
    name: string,
    decisive: string,
    phases: IAutoMovieMotionHumanPhases.IPhase<string>[],
    work: readonly IAutoMovieMotionHumanOperand[],
  ): IPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { decisive },
      },
      binding: { timing: { phases }, groups: { work } },
    };
  }

  /** Seat the bundle at its base site, steady it, then release and retract. */
  export function loadLaundry(p: ILoadLaundry): IPlay {
    return action("loadLaundry", "loaded", [
      { name: "approach", length: p.approachSeconds, fixed: true, event: false },
      { name: "loaded", length: p.dwellSeconds, fixed: true },
      { name: "released", length: p.retractSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.place({
        prop: p.bundle, side: p.side, via: p.baseSite,
        setback: p.setback, retreat: p.retreat,
        target: { type: "rest", on: p.receiving }, freedom: { type: "fixed" },
        start: "start", time: "loaded", holdEnd: "released", end: "end",
      }),
    ]);
  }

  /** Scrub out and back against the dish before lifting the sponge clear. */
  export function washDish(p: IWashDish): IPlay {
    return action("washDish", "scrubStart", [
      { name: "approach", length: p.approachSeconds, fixed: true, event: false },
      { name: "scrubStart", length: p.outSeconds, fixed: true },
      { name: "scrubTurn", length: p.backSeconds, fixed: true },
      { name: "scrubEnd", length: p.liftSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.sponge, lead: p.side, frame: p.dish,
        path: [
          { time: "scrubStart", pose: p.contact },
          { time: "scrubTurn", pose: p.far },
          { time: "scrubEnd", pose: p.contact },
          { time: "end", pose: p.clear },
        ],
      }),
    ]);
  }

  /** Raise the knife, cut on the board and lift clear without releasing it. */
  export function chopOnBoard(p: IChopOnBoard): IPlay {
    return action("chopOnBoard", "cut", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "raised", length: p.cutSeconds, fixed: true },
      { name: "cut", length: p.liftSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.knife, lead: p.side, frame: p.board,
        path: [
          { time: "raised", pose: p.raised },
          { time: "cut", pose: p.cut },
          { time: "end", pose: p.clear },
        ],
      }),
    ]);
  }

  /** Tip the held cup at the lips and dwell before lowering it. */
  export function takeMedicine(p: ITakeMedicine): IPlay {
    return action("takeMedicine", "tipped", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "atLips", length: p.tipSeconds, fixed: true },
      { name: "tipped", length: p.dwellSeconds, fixed: true },
      { name: "lower", length: p.lowerSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.cup, lead: p.side, frame: p.mouth,
        path: [
          { time: "atLips", pose: p.atLips },
          { time: "tipped", pose: p.tipped },
          { time: "lower", pose: p.tipped },
          { time: "end", pose: p.lowered },
        ],
      }),
    ]);
  }

  /** Keep the mouthpiece sealed throughout the digit press and return. */
  export function useInhaler(p: IUseInhaler): IPlay {
    return action("useInhaler", "actuated", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "sealed", length: p.pressSeconds, fixed: true },
      { name: "actuated", length: p.releaseSeconds, fixed: true },
      { name: "lower", length: p.lowerSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.inhaler, lead: p.side, frame: p.mouth,
        path: [
          { time: "sealed", pose: p.sealed },
          { time: "lower", pose: p.sealed },
          { time: "end", pose: p.lowered },
        ],
      }),
      AutoMovieMotionHumanHand.sequence({
        side: p.side, prop: p.inhaler, start: "sealed", back: "lower",
        keys: [{ time: "actuated", digits: [p.press], stop: true }],
      }),
    ]);
  }

  /** Release at the displayed grip velocity and relax the hand as the prop falls. */
  export function dropObject(p: IDropObject): IPlay {
    return action("dropObject", "dropped", [
      { name: "hold", length: p.holdSeconds, fixed: true, event: false },
      { name: "dropped", length: p.openSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.prepareLaunch({
        prop: p.prop, sides: [p.side], time: "dropped", aim: { type: "inherit" },
      }),
      AutoMovieMotionHumanHand.shape({
        side: p.side, start: "dropped", shape: "relaxed",
      }),
    ]);
  }

  /** One laundry placement into an open receptacle. */
  export interface ILoadLaundry {
    /** Length of the final straight approach in metres. */
    setback: number;
    /** Distance the placing hand withdraws after release in metres. */
    retreat: number;
    /** Rigid bundle already in hand. */
    bundle: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** Material site on the bundle that lands on the receiving frame. */
    baseSite: string;
    /** Fixed receiving frame inside the washer or basket. */
    receiving: IAutoMovieMotionFrameTarget;
    /** Seconds to bring the bundle to the receiving frame. */
    approachSeconds: number;
    /** Seconds to steady the bundle before release. */
    dwellSeconds: number;
    /** Seconds to open the hand and pull it clear. */
    retractSeconds: number;
  }

  /** One scrubbing pass on a supported dish. */
  export interface IWashDish {
    /** Sponge already in hand. */
    sponge: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The frame of the supported dish. */
    dish: IAutoMovieMotionFrameTarget;
    /** Sponge pose in `dish` at both ends of the scrub's round trip. */
    contact: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` at the turn of the scrub. */
    far: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` after lifting off. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to lower onto the dish. */
    approachSeconds: number;
    /** Seconds along the outward pass. */
    outSeconds: number;
    /** Seconds along the return pass. */
    backSeconds: number;
    /** Seconds to lift off. */
    liftSeconds: number;
  }

  /** One chopping stroke through an ingredient. */
  export interface IChopOnBoard {
    /** Knife already in hand. */
    knife: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The cutting board's frame. */
    board: IAutoMovieMotionFrameTarget;
    /** Knife pose in `board` above the ingredient. */
    raised: IAutoMovieRigidTransform;
    /** Knife pose in `board` with the edge at the cutting surface. */
    cut: IAutoMovieRigidTransform;
    /** Knife pose in `board` after the edge clears the surface. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to raise the knife. */
    raiseSeconds: number;
    /** Seconds for the chopping stroke. */
    cutSeconds: number;
    /** Seconds to clear the cutting surface. */
    liftSeconds: number;
  }

  /** One sip from a prepared medicine cup. */
  export interface ITakeMedicine {
    /** Medicine cup already in hand. */
    cup: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Cup pose in `mouth` at first lip contact. */
    atLips: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` tipped with the rim still at the lips. */
    tipped: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** Seconds to reach the lips. */
    raiseSeconds: number;
    /** Seconds to tip the cup. */
    tipSeconds: number;
    /** Seconds to hold the cup tipped. */
    dwellSeconds: number;
    /** Seconds to lower the cup. */
    lowerSeconds: number;
  }

  /** One staged actuation of a held inhaler. */
  export interface IUseInhaler {
    /** Uncapped inhaler already in hand. */
    inhaler: string;
    /** The holding and pressing hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Inhaler pose in `mouth` during the actuation. */
    sealed: IAutoMovieRigidTransform;
    /** Inhaler pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** The pressed digit's angles or a momentary touch on the actuator frame. */
    press: IAutoMovieMotionHumanHandSequencePose | IActuatorTouch;
    /** Seconds to bring the mouthpiece to the lips. */
    raiseSeconds: number;
    /** Seconds from the seal to the pressed key. */
    pressSeconds: number;
    /** Seconds for the digit to release and return. */
    releaseSeconds: number;
    /** Seconds to lower the device. */
    lowerSeconds: number;
  }

  /** A digit touches the actuator at `actuated` and can return immediately. */
  export interface IActuatorTouch extends IAutoMovieMotionHumanHandSequenceContact {
    /** The touch ends at its key. */
    hold: false;
  }

  /** A fumble ending with one prop dropped. */
  export interface IDropObject {
    /** Prop already in hand. */
    prop: string;
    /** The hand that loses the prop. */
    side: AutoMovieHumanSide;
    /** Seconds before the grip ends. */
    holdSeconds: number;
    /** Seconds to relax the hand after release. */
    openSeconds: number;
  }
}
