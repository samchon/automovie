import type {
  AutoMovieBodySide,
  IAutoMovieFrameMass,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { UP } from "../../../internal/statement/UP";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { measured } from "../../../internal/statement/measured";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWalk } from "../../locomotion/walking/AutoMovieMotionWalk";

/** A body that lowers itself before somebody over feet that bear it. What the hands and the head do is a further act. */
export namespace AutoMovieMotionBow {
  /** Who goes down, and when. */
  export interface IWho
    extends IAutoMovieMotionStart, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** When standing before ends, counted from the begin. */
    readonly still: AutoMovieMotionWhen;

    /** Durations down, there and up, each counted from the beat before. */
    readonly lowers: AutoMovieMotionWhen;
    readonly stays: AutoMovieMotionWhen;
    readonly rises: AutoMovieMotionWhen;
  }

  /** A trunk that leans over the hips. */
  export interface IBow extends IWho {
    /** Degrees by which the trunk leans, up to a right angle. */
    readonly degrees: number;

    /** Degrees by which the trunk may miss its lean and still counts as there. */
    readonly tolerance: number;
  }

  /**
   * Bow from the hips over feet that stay. The centre of mass, with all that the body wears and
   * carries, stays over the place where it was, so the hips go back as far as that takes.
   *
   * @returns The act with the moments `begin`, `still`, `low`, `left`, `risen` and `end`.
   */
  export function bow(
    { body, stood, still, lowers, stays, rises, degrees, tolerance, ...start }: IBow,
  ): IAutoMovieStagingGroup {
    const from = stood ?? start.from;
    const { hipsAt, chestAt, footing } = standsOn({ body, stood: from });
    const weight: IAutoMovieFrameMass = {
      type: "mass",
      bodies: [bodyOf.id(body)],
    };
    const above: IAutoMovieMotionPlacing = {
      frame: weight,
      in: held(weight, from),
      place: { x: 0, z: 0 },
      spread: spreadsOf(body).hips,
    };
    // How far ahead or back the hips are is left to the weight.
    const down = {
      root: { ...hipsAt({}), place: { x: 0, y: 0 } },
      named: [above],
    };
    /** The line from the hips to the chest leans, wherever the hips are. */
    const leans: IAutoMovieStagingGoal = {
      ...measured("leans", during(at(`${start.id}/low`), at(`${start.id}/left`)), {
        type: "angle", a: shifted(held(onPart(body), from), undefined, { ...LEVEL, turns: [{ axis: "x", degrees }] }), axisA: UP,
        b: { type: "aimed", from: onPart(body), axis: UP, toward: onPart(body, "chest") }, axisB: UP,
      }, { least: 0, most: tolerance }),
      ...(start.location === undefined ? {} : { location: start.location }), approach: { from: at(`${start.id}/still`) },
    };
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
      // Declare `leans` before `down` so the trunk lean outranks the centering wishes at both `low` and `left`.
      beats: [beat("still", still, { free: [leans] }), beat("low", lowers, { ...down, sets: "still" }), beat("left", stays, down), beat("risen", rises, { root: hipsAt({}), named: [chestAt({})] })],
      contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))),
    });
  }

  /** A foot that goes behind the other one while the hips sink. */
  export interface ICurtsy extends IWho {
    /** The foot that goes behind. */
    readonly behind: AutoMovieBodySide;

    /** Legs by which the hips sink. */
    readonly sinks: number;

    /** Duration of the step behind, and of the one back. */
    readonly steps: AutoMovieMotionWhen;

    /** Legs by which the foot goes back, and over to the other side. */
    readonly back: number;
    readonly across: number;

    /** Duration of settling after the foot comes home. */
    readonly settles: AutoMovieMotionWhen;
  }

  /**
   * Curtsy: one foot goes behind the other onto its toes, the hips sink and rise, and it comes back.
   *
   * @returns The act with the moments `begin`, `still`, `placed`, `low`, `left`, `risen`, `home`, `settled` and `end`.
   */
  export function curtsy(
    { body, stood: stoodAt, still, lowers, stays, rises, behind, sinks, steps, back, across, settles, ...start }: ICurtsy,
  ): IAutoMovieStagingGroup {
    const stood = stoodAt ?? start.from;
    const { hipsAt, footing } = standsOn({ body, stood });
    const { legs } = limbsOf(body);
    const front: AutoMovieBodySide = otherOf(behind);
    const low = hipsAt(legs({ y: sum({ value: sinks, factor: -1 }) }));
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
      beats: [
        beat("still", still), beat("placed", steps), beat("low", lowers, { root: low, sets: "placed" }), beat("left", stays, { root: low }),
        beat("risen", rises, { root: hipsAt({}) }), beat("home", steps), beat("settled", settles, { root: hipsAt({}) }),
      ],
      contacts: [
        ...FOOT_PARTS.map((part) => footing(`${front}${part}`, {}, { from: "begin", to: null, sets: null })),
        ...FOOT_PARTS.map((part) => footing(`${behind}${part}`, {}, { from: "begin", to: "still", sets: null })),
        // Behind it stands on its toes alone, and its heel may rise.
        {
          ...footing(`${behind}ToePads`, legs({ x: sum({ value: across, factor: outOf(front) }), z: sum({ value: back, factor: -1 }) }), { from: "placed", to: "risen", sets: "still" }),
          hold: foothold.TUCKED,
        },
        ...FOOT_PARTS.map((part) => footing(`${behind}${part}`, {}, { from: "home", to: null, sets: "risen" })),
      ],
    });
  }
}
