import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Everyday handling of cloth and cord through physical hand contacts. */
export namespace AutoMovieMotionHumanTextile {
  /** A contact or target for each hand. */
  export type Hands<T> = Readonly<Record<AutoMovieHumanSide, T>>;

  /** The material particle and the frame the gripping socket meets. */
  export interface IPinch {
    /** Particle in the textile's native row-major order. */
    particle: number;
    /** Location of that particle when the fingers close. */
    at: IAutoMovieMotionFrameTarget;
  }

  /** One move of the held textile. */
  export interface IStroke {
    /** Seconds from the preceding pair of hand positions. */
    seconds: number;
    /** The gripping sockets' destinations. */
    to: Hands<IAutoMovieMotionFrameTarget>;
  }

  /** The grasp and release surrounding a two-handed material action. */
  export interface ICourse {
    /** The soft textile subject. */
    prop: string;
    /** The two free and distinct particles the hands take. */
    grasp: Hands<IPinch>;
    /** Seconds to reach and take the textile. */
    approach: number;
    /** Seconds to hold the final shape before letting go. */
    hold: number;
    /** Seconds to return the arms after release. */
    withdraw: number;
  }

  /** Lift the towel's free edge and bring it over the supported half. */
  export interface IFold extends ICourse {
    /** Give the edge room to turn above the work surface. */
    lift: IStroke;
    /** Bring the held corners over their opposite corners. */
    fold: IStroke;
  }

  /** A held flag and the course of its staff during the wave. */
  export interface IWave {
    /** The separate soft flag subject with its hoist bound to `staff`. */
    flag: string;
    /** The rigid staff already held by `side`. */
    staff: string;
    /** The hand that leads the flag. */
    side: AutoMovieHumanSide;
    /** The reference frame for the staff's poses. */
    frame: IAutoMovieMotionFrameTarget;
    /** The first staff pose and the travel time to it. */
    outward: IStaffStroke;
    /** The reverse stroke. */
    inward: IStaffStroke;
    /** The closing stroke and where the staff stays. */
    settle: IStaffStroke;
  }

  /** One posed staff key. */
  export interface IStaffStroke {
    /** Seconds from the preceding key. */
    seconds: number;
    /** The staff's frame in the authored reference frame, metres. */
    pose: IAutoMovieRigidTransform;
  }

  /** Snap a sheet out, then check its motion at an authored second pose. */
  export interface IShake extends ICourse {
    /** Lift and open the portion held between both hands. */
    open: IStroke;
    /** The sharp stroke that travels through the unsupported sheet. */
    snap: IStroke;
    /** Check the stroke and keep the sheet spread before release. */
    catch: IStroke;
  }

  /** Draw a rope from two named particles. */
  export interface IPull extends ICourse {
    /** Draw the two grips without changing which particles the hands hold. */
    pull: IStroke;
  }

  /** Cross, thread and cinch a shoelace that's supported at its centre. */
  export interface ITie extends ICourse {
    /** Cross the two free strands. */
    cross: IStroke;
    /** Carry a free end through the opening. */
    thread: IStroke;
    /** Bring the hands apart to tighten the threaded crossing. */
    cinch: IStroke;
  }

  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  interface IKey extends IStroke {
    name: string;
  }

  function play(
    name: string,
    decisive: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    require: IAutoMovieMotionHumanBase.IEntryRequirement,
    work: readonly IAutoMovieMotionHumanOperand[],
  ): IPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: { require } },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { decisive },
      },
      binding: { timing, groups: { work } },
    };
  }

  function material(
    name: string,
    p: ICourse,
    keys: readonly [IKey, ...IKey[]],
    decisive: string,
    anchored?: true,
  ): IPlay {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", length: p.approach, fixed: true, event: false },
    ];
    let from: string = "grasped";
    for (const key of keys) {
      phases.push({ name: from, length: key.seconds, fixed: true });
      from = key.name;
    }
    phases.push(
      { name: from, length: p.hold, fixed: true },
      { name: "released", length: p.withdraw, fixed: true },
    );
    function grip(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
      const { at, particle } = p.grasp[side];
      function point(start: string, target: IAutoMovieMotionFrameTarget): IAutoMovieMotionHumanReach.IStage<string> {
        return {
          type: "goal", start,
          goal: { effector: { type: "hand", side, surface: "grip" }, target, align: "frame" },
        };
      }
      return AutoMovieMotionHumanGrip.on<string>({
        side, time: "grasped", release: "released", back: "end",
        target: {
          type: "material", entity: p.prop, particle,
          ...(anchored === undefined ? {} : { anchored }),
        },
        stages: [
          point("grasped", at),
          ...keys.map((key) => point(key.name, key.to[side])),
        ],
      });
    }
    return play(name, decisive, { phases }, { free: ["left", "right"] }, [grip("left"), grip("right")]);
  }

  /** Carry the free corners above the supported half before folding them down. */
  export function foldTowel(p: IFold): IPlay {
    return material("foldTowel", p, [
      { ...p.lift, name: "lifted" },
      { ...p.fold, name: "folded" },
    ], "folded");
  }

  /** Require the flag's hoist on the same staff that the waving hand holds. */
  export function waveFlag(p: IWave): IPlay {
    return play("waveFlag", "reversed", {
      phases: [
        { name: "extend", length: p.outward.seconds, fixed: true, event: false },
        { name: "extended", length: p.inward.seconds, fixed: true },
        { name: "reversed", length: p.settle.seconds, fixed: true },
      ],
      names: { end: "settled" },
    }, {
      held: [{ prop: p.staff, side: p.side }],
      hoist: { textile: p.flag, staff: p.staff },
    }, [
      AutoMovieMotionHumanCustody.move({
        prop: p.staff, lead: p.side, frame: p.frame,
        path: [
          { time: "extended", pose: p.outward.pose },
          { time: "reversed", pose: p.inward.pose },
          { time: "settled", pose: p.settle.pose },
        ],
      }),
    ]);
  }

  /** Spread and snap the sheet before checking its motion. */
  export function shakeSheet(p: IShake): IPlay {
    return material("shakeSheet", p, [
      { ...p.open, name: "opened" },
      { ...p.snap, name: "snapped" },
      { ...p.catch, name: "caught" },
    ], "snapped");
  }

  /** Draw the two named rope particles without taking custody of the root. */
  export function pullRope(p: IPull): IPlay {
    return material("pullRope", p, [{ ...p.pull, name: "pulled" }], "pulled");
  }

  /** Cross, thread and cinch the free ends against the lace anchor. */
  export function tieShoelace(p: ITie): IPlay {
    return material("tieShoelace", p, [
      { ...p.cross, name: "crossed" },
      { ...p.thread, name: "threaded" },
      { ...p.cinch, name: "cinched" },
    ], "cinched", true);
  }
}
