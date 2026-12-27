import type {
  AutoMovieBodySide,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { UP } from "../../../internal/statement/UP";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { onPart } from "../../../internal/statement/onPart";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { bendsOf } from "../../../internal/whole-body/bendsOf";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsBent } from "../../../internal/whole-body/limbsBent";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWalk } from "../walking/AutoMovieMotionWalk";

/** A body that stands jumps off both feet, or off one foot after a step, and lands on both. What the hands do is a further act. */
export namespace AutoMovieMotionJump {
  /** Hips and chest places at a crouch or landing, in legs relative to the stance footfall. */
  export interface IPose {
    readonly hips: { readonly y: number; readonly z: number };
    readonly chest: { readonly z: number };
  }

  /** Authored step before a one-foot jump, with its beat durations, passing foot height and airborne free-leg bends. */
  export interface IStep {
    readonly free: AutoMovieBodySide;
    readonly z: number;
    readonly loads: AutoMovieMotionWhen;
    readonly passes: AutoMovieMotionWhen;
    readonly plants: AutoMovieMotionWhen;
    /** Legs by which the swinging foot rises as it passes. */
    readonly lift: number;
    /** Hip and knee flexion in degrees for the free leg at `air`. */
    readonly airBends: { readonly hip: number; readonly knee: number };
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

    /**
     * Seconds in the air, which say how high it goes, and legs that it goes ahead. Both halves of the
     * flight take them, so a drawn number is drawn once `per: "body"`.
     */
    readonly flight: IAutoMovieStagingNumber;
    readonly ahead?: number;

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
    { body, id, location, from, until, stood = from, still, sinks, pushes, low, absorbed, absorbs, stands: standsUp, flight, ahead = 0, turns, step, kicks }: IJump,
  ): IAutoMovieStagingGroup {
    const { legs } = limbsOf(body);
    const { hipsAt, massOver, chestAt, footRaised, footing } = standsOn({
      body,
      stood,
    });
    const half = sum({ value: flight, factor: 0.5 });
    const start: number = step?.z ?? 0;
    const lands = sum(start, ahead);
    const bears = SIDES.filter((side) => side !== step?.free);
    const [first, ...others] = [
      beat("still", still),
      ...(step === undefined ? [] : [
        beat("loads", step.loads, { root: hipsAt({ x: null, y: null, z: null }), named: [massOver({ [`${step.free}Sole`]: 1 })], sets: "still" }),
        beat("passes", step.passes, { named: [footRaised(otherOf(step.free), legs({ y: step.lift, z: sum({ value: start, factor: 0.5 }) }))] }),
        beat("plants", step.plants, { root: hipsAt({ x: null, y: null, z: null }), named: [massOver({ [`${step.free}ToePads`]: 0.55, [`${bears[0]!}Sole`]: 0.45 })] }),
      ]),
      beat("low", sinks, { root: hipsAt(legs({ y: low.hips.y, z: sum(start, low.hips.z) })), named: [chestAt(legs({ z: sum(start, low.chest.z) }))], sets: step === undefined ? "still" : null }),
      beat("takeoff", pushes),
      // The knee of the free leg drives up against the hips, so it flies with the body.
      beat("air", half, step === undefined ? {} : { bends: bendsOf(body, limbsBent(step.airBends, [step.free])) }), beat("land", half, turns === undefined ? {} : { turns: { from: "takeoff", frame: onPart(body), in: { type: "world" }, axis: UP, count: turns, hold: { turnX: bounded(12), turnY: bounded(12), turnZ: bounded(12) } } }),
      beat("absorbed", absorbs, { root: hipsAt(legs({ y: absorbed.hips.y, z: sum(start, ahead, absorbed.hips.z) })), named: [chestAt(legs({ z: sum(start, ahead, absorbed.chest.z) }))], sets: "land" }), beat("stood", standsUp, { root: hipsAt(legs({ z: lands })) }),
    ];
    const who = bodyOf.id(body);
    const stands: string = step === undefined ? "begin" : "plants";
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others],
      balanced: [{ bodies: [who], from: "begin", to: step === undefined ? "low" : "loads" }, { bodies: [who], from: "stood", to: null }],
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
