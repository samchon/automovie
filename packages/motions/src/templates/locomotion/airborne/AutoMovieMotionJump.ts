import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { PASSAGE } from "../../../internal/statement/PASSAGE";
import { UP } from "../../../internal/statement/UP";
import { bounded } from "../../../internal/statement/bounded";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { bendsOf } from "../../../internal/whole-body/bendsOf";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsBent } from "../../../internal/whole-body/limbsBent";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWalk } from "../walking/AutoMovieMotionWalk";

/** A body that stands jumps off both feet, or off one foot after a step, and lands on both. What the hands do is a further act. */
export namespace AutoMovieMotionJump {
  /** Hips and chest places at a crouch or landing, in legs relative to the stance footfall. */
  export interface IPose {
    readonly hips: { readonly y: IAutoMovieStagingNumber; readonly z: IAutoMovieStagingNumber };
    readonly chest: { readonly z: IAutoMovieStagingNumber };
  }

  /** Authored step before a one-foot jump, with its beat durations, passing foot height and airborne free-leg bends. */
  export interface IStep {
    readonly free: AutoMovieBodySide;
    readonly z: IAutoMovieStagingNumber;
    readonly loads: AutoMovieMotionWhen;
    readonly passes: AutoMovieMotionWhen;
    readonly plants: AutoMovieMotionWhen;
    /** Legs by which the swinging foot rises as it passes. */
    readonly lift: IAutoMovieStagingNumber;
    /** Share of the hip centering over the foot that has just come down at `plants`. The rest is over the toe pads of the free foot. */
    readonly landingShare: IAutoMovieStagingNumber;
    /** Hip and knee flexion in degrees for the free leg at `air`. */
    readonly airBends: { readonly hip: IAutoMovieStagingNumber; readonly knee: IAutoMovieStagingNumber };
  }

  /** A jump. All ways are legs of whoever jumps. */
  export interface IJump
    extends IAutoMovieMotionStart, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** Durations of standing, of sinking and of the push, each counted from the beat before. */
    readonly still: AutoMovieMotionWhen;
    readonly sinks: AutoMovieMotionWhen;
    readonly pushes: AutoMovieMotionWhen;

    /** Hips and chest places at the crouch before takeoff, in legs relative to the takeoff footfall. */
    readonly low: IPose;

    /** Hips and chest places at the landing absorption, in legs relative to the landing footfall. */
    readonly absorbed: IPose;

    /** Durations of landing absorption and returning to a stand, each counted from the beat before. */
    readonly absorbs: AutoMovieMotionWhen;
    readonly stands: AutoMovieMotionWhen;

    /** Seconds from takeoff to landing. The midpoint follows that whole interval, even for one draw per occurrence. */
    readonly flight: IAutoMovieStagingNumber;

    /** Authored apex height of the hips above standing height at `air`, in legs, independent of `flight` duration. Defaults to `0.25` when omitted. */
    readonly apex?: IAutoMovieStagingNumber;

    /** Legs that it goes ahead, 0 on the spot. */
    readonly ahead: IAutoMovieStagingNumber;

    /** Whole turns in the air to the left, negative to the right. None when absent. */
    readonly turns?: number;

    /** A step of the other foot, off which it jumps, and the legs of it. Off both feet when absent. */
    readonly step?: IStep;

    /** A foot that another act leads until `air`. */
    readonly kicks?: AutoMovieBodySide;
  }

  /**
   * Jump.
   *
   * @returns The act with the moments `begin`, `still`, `low`, `takeoff`, `air`, half way through the
   *   flight, `land`, `absorbed`, `stood` and `end`. A step has `loads`, `passes` and `plants` before `low`.
   */
  export function jump(
    { body, id, location, from, until, stood: reference, still, sinks, pushes, low, absorbed, absorbs, stands: standsUp, flight, apex = DEFAULT_APEX, ahead: advance, turns, step, kicks }: IJump,
  ): IAutoMovieStagingGroup {
    const stood = reference === undefined
      ? PASSAGE.at("begin")
      : sharedMoment("@Passage/stand", reference);
    const { legSpan } = limbsOf(body);
    const legs = (place: sized.IPlace<IAutoMovieStagingNumber>): sized.IShift => sized.place(legSpan, place);
    const { hipsAt, hipsOver, chestAt, footRaised, footing } = standsOn({
      body,
      stood,
    });
    const start = step === undefined ? 0 : sharedNumber("@Passage/step", step.z);
    const ahead = sharedNumber("@Passage/ahead", advance);
    const lands = sum(start, ahead);
    // The shares of both feet at `plants` come from one value.
    const planted = step === undefined ? 0 : sharedNumber("@Passage/landingShare", step.landingShare);
    const bears = step === undefined ? SIDES : [otherOf(step.free)];
    const [first, ...others] = [
      beat("still", still),
      ...(step === undefined ? [] : [
        beat("loads", step.loads, { root: hipsAt({ x: null, y: null, z: null }), named: [hipsOver({ [`${step.free}Sole`]: 1 })], sets: "still" }),
        beat("passes", step.passes, { named: [footRaised(otherOf(step.free), legs({ y: step.lift, z: sum({ value: start, factor: 0.5 }) }))] }),
        beat("plants", step.plants, { root: hipsAt({ x: null, y: null, z: null }), named: [hipsOver({ [`${step.free}ToePads`]: sum(1, { value: planted, factor: -1 }), [`${bears[0]!}Sole`]: planted })] }),
      ]),
      beat("low", sinks, { root: hipsAt(legs({ y: low.hips.y, z: sum(start, low.hips.z) })), named: [chestAt(legs({ z: sum(start, low.chest.z) }))], sets: step === undefined ? "still" : null }),
      beat("takeoff", pushes),
      // Authored apex height at `air`, independent of flight duration (no gravity).
      beat("air", { type: "between", from: PASSAGE.at("takeoff"), to: PASSAGE.at("land"), share: 0.5 }, {
        root: hipsAt(legs({ y: apex, z: sum(start, { value: ahead, factor: 0.5 }) })),
        ...(step === undefined ? {} : { bends: bendsOf(body, limbsBent(step.airBends, [step.free])) }),
      }),
      beat("land", flight, {
        after: "takeoff",
        turns: turns === undefined ? null : { from: "takeoff", frame: AutoMovieMotionFrame.on(body), in: { type: "world" }, axis: UP, count: turns, hold: ROUND },
      }),
      beat("absorbed", absorbs, { root: hipsAt(legs({ y: absorbed.hips.y, z: sum(start, ahead, absorbed.hips.z) })), named: [chestAt(legs({ z: sum(start, ahead, absorbed.chest.z) }))], sets: "land" }), beat("stood", standsUp, { root: hipsAt(legs({ z: lands })) }),
    ];
    const stands: string = step === undefined ? "begin" : "plants";
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others],
      contacts: [
        ...(step === undefined ? [] : [
          ...FOOT_PARTS.map((part) => footing(`${bears[0]!}${part}`, {}, { from: "begin", to: "loads", sets: null })), footing(`${step.free}Heel`, {}, { from: "begin", to: "plants", sets: null }), footing(`${step.free}ToePads`, {}, { from: "begin", to: "low", sets: null }),
        ]),
        ...bears.flatMap((side) => [footing(`${side}Heel`, legs({ z: start }), { from: stands, to: "low", sets: null }), footing(`${side}ToePads`, legs({ z: start }), { from: stands, to: "takeoff", sets: null })]),
        ...SIDES.map((side) => foothold({ body, stood, part: `${side}Sole`, goes: legs({ z: lands }), span: { from: "land", to: null, sets: side === kicks ? "air" : "takeoff" } })),
      ],
    });
  }
}

/** Authored default apex height in legs when the caller omits `apex`. */
const DEFAULT_APEX: number = 0.25;

/** Degrees about each axis within which a body that turned in the air faces as it does after the whole turns. */
const ROUND: IAutoMovieDirections = { turnX: bounded(12), turnY: bounded(12), turnZ: bounded(12) };
