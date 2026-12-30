import type {
  AutoMovieBodySide,
  IAutoMovieFrameMass,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { standingAt } from "../../../internal/locomotion/standingAt";
import { PASSAGE } from "../../../internal/statement/PASSAGE";
import { UP } from "../../../internal/statement/UP";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { goalInterval } from "../../../internal/statement/goalInterval";
import { isMoment } from "../../../internal/statement/isMoment";
import { measured } from "../../../internal/statement/measured";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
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
    readonly degrees: IAutoMovieStagingNumber;

    /** Degrees by which the trunk may miss its lean and still counts as there. */
    readonly tolerance: IAutoMovieStagingNumber;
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
    const from = standingAt(start.from, stood);
    const { hipsAt, chestAt, footing, spreads } = standsOn({ body, stood: from });
    const weight: IAutoMovieFrameMass = {
      type: "mass",
      bodies: [bodyOf.id(body)],
    };
    const above: IAutoMovieMotionPlacing = {
      frame: weight,
      in: AutoMovieMotionFrame.held(weight, from),
      place: { x: 0, z: 0 },
      spread: spreads.hips,
    };
    // How far ahead or back the hips are is left to the weight.
    const down = {
      root: { ...hipsAt({}), place: { x: 0, y: 0 } },
      named: [above],
    };
    /** The line from the hips to the chest leans, wherever the hips are. */
    const leans: IAutoMovieStagingGoal = {
      ...measured("leans", goalInterval(PASSAGE.at("low"), PASSAGE.at("left")), {
        type: "angle", a: AutoMovieMotionFrame.beside(AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), from), undefined, AutoMovieMotionFrame.turned("x", degrees)), axisA: UP,
        b: { type: "aimed", from: AutoMovieMotionFrame.on(body), axis: UP, toward: AutoMovieMotionFrame.on(body, "chest") }, axisB: UP,
      }, { least: 0, most: tolerance }),
      ...(start.location === undefined ? {} : { location: start.location }), approach: { from: PASSAGE.at("still") },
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
    readonly sinks: IAutoMovieStagingNumber;

    /** Duration of the step behind, and of the one back. */
    readonly steps: AutoMovieMotionWhen;

    /** Legs by which the foot goes back, and over to the other side. */
    readonly back: IAutoMovieStagingNumber;
    readonly across: IAutoMovieStagingNumber;

    /** Duration of settling after the foot comes home. */
    readonly settles: AutoMovieMotionWhen;
  }

  /**
   * Curtsy: one foot goes behind the other onto its toes, the hips sink and rise, and it comes back.
   *
   * @returns The act with the moments `begin`, `still`, `placed`, `low`, `left`, `risen`, `home`, `settled` and `end`.
   */
  export function curtsy(
    { body, stood: stoodAt, still, lowers, stays, rises, behind, sinks, steps: duration, back, across, settles, ...start }: ICurtsy,
  ): IAutoMovieStagingGroup {
    const stood = standingAt(start.from, stoodAt);
    const { hipsAt, footing } = standsOn({ body, stood });
    const steps: AutoMovieMotionWhen = isMoment(duration)
      ? sharedMoment("@Passage/step", duration)
      : typeof duration !== "number" && duration.type === "reach"
        ? {
            ...duration,
            frame: sharedFrame("@Passage/stepFrame", duration.frame),
            to: sharedFrame("@Passage/stepTarget", duration.to),
          }
        : sharedNumber("@Passage/step", duration);
    const { legSpan: span } = limbsOf(body);
    const front: AutoMovieBodySide = otherOf(behind);
    const low = hipsAt(sized.place(span, {
      y: sum({ value: sharedNumber("@Passage/sink", sinks), factor: -1 }),
    }));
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
          ...footing(`${behind}ToePads`, sized.place(span, { x: sum({ value: across, factor: outOf(front) }), z: sum({ value: back, factor: -1 }) }), { from: "placed", to: "risen", sets: "still" }),
          hold: foothold.TUCKED,
        },
        ...FOOT_PARTS.map((part) => footing(`${behind}${part}`, {}, { from: "home", to: null, sets: "risen" })),
      ],
    });
  }
}
