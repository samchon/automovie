import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { beat } from "../../../internal/whole-body/beat";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { AutoMovieMotionWalk } from "../../locomotion/walking/AutoMovieMotionWalk";

/** A body that lowers itself before somebody over feet that bear it. What the hands and the head do is a further act. */
export namespace AutoMovieMotionBow {
  /** Who goes down, and when. */
  export interface IWho extends IAutoMovieMotionStart, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** Seconds of standing before. 0.3 when absent. */
    readonly still?: number;

    /** Seconds down, there and up. */
    readonly lowers: number;
    readonly stays: number;
    readonly rises: number;
  }

  /** A trunk that leans over the hips. */
  export interface IBow extends IWho {
    /** Degrees by which the trunk leans, up to a right angle. */
    readonly degrees: number;
  }

  /**
   * Bow from the hips over feet that stay. The hips go back against the weight of the trunk.
   *
   * @returns The act with the moments `begin`, `still`, `low`, `left`, `risen` and `end`.
   */
  export function bow({ body, stood, still = 0.3, lowers, stays, rises, degrees, ...start }: IBow): IAutoMovieStagingGroup {
    const { hipsAt, chestAt, footing } = standsOn({ body, stood: stood ?? start.from });
    const { legs } = limbsOf(body);
    const back = legs({ z: -BEHIND * degrees });
    const down = { root: hipsAt(back), named: [chestAt({ z: sized.of({ body, to: "chest" }, Math.sin((degrees * Math.PI) / 180)) }, back)] };
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
      beats: [beat("still", still), beat("low", lowers, { ...down, sets: "still" }), beat("left", stays, down), beat("risen", rises, { root: hipsAt({}), named: [chestAt({})] })],
      contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))),
    });
  }

  /** A foot that goes behind the other one while the hips sink. */
  export interface ICurtsy extends IWho {
    /** The foot that goes behind. */
    readonly behind: AutoMovieHumanSide;

    /** Legs by which the hips sink. */
    readonly sinks: number;

    /** Seconds of the step behind, and of the one back. */
    readonly steps: number;

    /** Legs by which the foot goes back, and over to the other side. */
    readonly back?: number;
    readonly across?: number;
  }

  /**
   * Curtsy: one foot goes behind the other onto its toes, the hips sink and rise, and it comes back.
   *
   * @returns The act with the moments `begin`, `still`, `placed`, `low`, `left`, `risen`, `home`, `settled` and `end`.
   */
  export function curtsy({ body, stood: stoodAt, still = 0.3, lowers, stays, rises, behind, sinks, steps, back = 0.3, across = 0.15, ...start }: ICurtsy): IAutoMovieStagingGroup {
    const stood = stoodAt ?? start.from;
    const { hipsAt, footing } = standsOn({ body, stood });
    const { legs } = limbsOf(body);
    const front: AutoMovieHumanSide = otherOf(behind);
    const low = hipsAt(legs({ y: -sinks }));
    // The outward normal of a sole looks down, so its +X goes to the right.
    const toes = onPart(body, `${behind}ToePads`);
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
      beats: [
        beat("still", still), beat("placed", steps), beat("low", lowers, { root: low, sets: "placed" }), beat("left", stays, { root: low }),
        beat("risen", rises, { root: hipsAt({}) }), beat("home", steps), beat("settled", 0.3, { root: hipsAt({}) }),
      ],
      contacts: [
        ...FOOT_PARTS.map((part) => footing(`${front}${part}`, {}, { from: "begin", to: null, sets: null })),
        ...FOOT_PARTS.map((part) => footing(`${behind}${part}`, {}, { from: "begin", to: "still", sets: null })),
        // Behind it stands on its toes alone, and its heel may rise.
        {
          a: facing(shifted(held(toes, stood), legs({ x: behind === "right" ? -across : across, z: -back }))), b: toes,
          hold: { x: ZERO, y: ZERO, z: ZERO, turnX: OPEN, turnY: bounded(15), turnZ: bounded(15) }, from: "placed", to: "risen", sets: "still",
        },
        ...FOOT_PARTS.map((part) => footing(`${behind}${part}`, {}, { from: "home", to: null, sets: "risen" })),
      ],
    });
  }
}

/** Legs by which the hips go back for each degree, so that the weight stays over the feet. Chosen. */
const BEHIND: number = 0.0019;
