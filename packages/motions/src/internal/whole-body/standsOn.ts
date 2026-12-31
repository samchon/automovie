import type {
  AutoMovieBodySide,
  IAutoMovieFrameMass,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { bodyOf } from "../statement/bodyOf";
import { foothold } from "./foothold";
import { levelAt } from "./levelAt";
import type { sized } from "./sized";
import { spreadsOf } from "./spreadsOf";

const { on: onPart, beside: shifted, facing, held } = AutoMovieMotionFrame;

/**
 * Places of the parts of a body, each counted from where the same part was when it stood: to the
 * left, up and ahead, by metres of the scene or by lengths of the body.
 */
export function standsOn({ body, stood, supportFrame }: standsOn.IStanding) {
  const spreads = spreadsOf(body);
  const supported = (frame: IAutoMovieFrameReference): IAutoMovieFrameReference =>
    supportFrame === undefined ? frame : {
      type: "carried", frame, from: held(supportFrame, stood), to: supportFrame,
    };
  /** Where a frame was, or so far from there. */
  const from = (part: string | undefined, over: sized.IShift | undefined): IAutoMovieFrameReference => {
    const initial = supported(held(onPart(body, part), stood));
    return over === undefined ? initial : shifted(initial, over);
  };
  /** One axis of a place, or nothing where it is open. */
  const along = (
    axis: "x" | "y" | "z",
    length: sized.ILength | null,
  ): sized.IShift => (length === null ? {} : { [axis]: length });
  return {
    spreads,
    /** The hips at a place, facing ahead. An axis that is `null` is open. A second shift is added to it, such as the way of a foot that they are over. */
    hipsAt: (
      { x = 0, y = 0, z = 0 }: sized.IOpenShift,
      over?: sized.IShift,
    ): IAutoMovieMotionPlacing =>
      ({ frame: onPart(body), in: from(undefined, over), place: { ...along("x", x), ...along("y", y), ...along("z", z) }, facing: 0, spread: spreads.hips }),

    /** The common centre of mass over what bears the body, such as one sole, or both by their shares. Its height is open. */
    massOver: (
      parts: standsOn.IBears,
      carries?: readonly string[],
    ): IAutoMovieMotionPlacing => {
      const members = Object.entries(parts).map(([part, weight]) => ({ frame: facing(onPart(body, part)), weight }));
      const weight: IAutoMovieFrameMass = { type: "mass", bodies: carries === undefined || carries.length === 0 ? [bodyOf.id(body)] : [bodyOf.id(body), ...carries] };
      return { frame: weight, in: members.length === 1 ? members[0]!.frame : { type: "between", members }, place: { x: 0, z: 0 }, spread: spreads.hips };
    },

    /** The chest over a place. Its height follows. */
    chestAt: (
      { x = 0, z = 0 }: Omit<sized.IOpenShift, "y">,
      over?: sized.IShift,
    ): IAutoMovieMotionPlacing =>
      ({ frame: onPart(body, "chest"), in: from("chest", over), place: { ...along("x", x), ...along("z", z) }, spread: spreads.chest }),

    /** The trunk leaning ahead and tipping to the right by degrees, wherever it is. */
    trunkAt: (
      leans: IAutoMovieStagingNumber,
      tips: IAutoMovieStagingNumber = 0,
    ): IAutoMovieMotionPlacing => ({ frame: onPart(body, "chest"), in: from("chest", undefined), leans, tips, spread: spreads.chest }),

    /** The sole of a foot in the air. An axis that is not stated is open. A second shift is added to it, such as the way to a rim that the body hangs under. */
    footRaised: (
      side: AutoMovieBodySide,
      place: sized.IShift,
      over?: sized.IShift,
    ): IAutoMovieMotionPlacing => {
      const sole = onPart(body, `${side}Sole`);
      const was = supported(levelAt(held(sole, stood), { body, stood }));
      return { frame: sole, in: over === undefined ? was : shifted(was, over), place, spread: spreads.sole };
    },

    /**
     * A part of a foot on the level where it stood. The foot may tilt over its heel, and both ends
     * may turn a little.
     *
     * @param part Such as `leftHeel` and `leftToePads`.
     */
    footing: (
      part: string,
      goes: foothold.IGoes,
      span: foothold.IFoothold["span"],
    ): AutoMovieMotionPassage.ICourse.IContact => {
      const contact = foothold({ body, stood, part, goes, span });
      return supportFrame === undefined ? contact : { ...contact, a: supported(contact.a) };
    },
  };
}
export namespace standsOn {
  /** Parts that bear a body, such as `leftSole`, with their shares, whose sum is 1. */
  export type IBears = Readonly<Record<string, sized.INumber>>;

  /** Who stands, and when. */
  export interface IStanding {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which it stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;

    /** Carry the initial stance with this moving support. Omit for a world reference. */
    readonly supportFrame?: IAutoMovieFrameReference;
  }
}
