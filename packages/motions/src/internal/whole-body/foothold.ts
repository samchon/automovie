import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";

import { ZERO } from "../statement/ZERO";
import { OPEN } from "../statement/OPEN";
import { bounded } from "../statement/bounded";
import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { turnedBy } from "../statement/turnedBy";
import { limbsOf } from "./limbsOf";
import { outOf } from "./outOf";
import { roundOf } from "./roundOf";
import { sideOfPart } from "./sideOfPart";
import { sized } from "./sized";

/**
 * A part of a foot on a level where it is when the foot has gone somewhere and turned there.
 *
 * All parts of a foot go round one point, so its heel and its toes agree about where it stands.
 */
export function foothold({ body, stood, part, goes: { x = 0, y = 0, z = 0, turn = 0, toes = 0, slope = 0 } = {}, about = "foot", hold, span }: foothold.IFoothold): AutoMovieMotionPassage.ICourse.IContact {
  const site = onPart(body, part);
  const side: AutoMovieBodySide = sideOfPart(part);
  const end = part.slice(side.length) as foothold.End;
  // The outward normal of a sole looks down, so its axes run and turn the other way round.
  const gone: IAutoMovieFrameReference = shifted(held(site, stood), { x: sized.times(x, -1), y: sized.times(y, -1), z });
  return { a: facing(turn === 0 && toes === 0 && slope === 0 ? gone : turned(gone, { body, side, end, turn, toes, slope, about })), b: site, hold: hold ?? HOLDS[end], ...span };
}
export namespace foothold {
  /** What a sole holds that is walked over: the heel strikes first and leaves first. */
  export const WALKED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(5), turnZ: bounded(5) };

  /** What the pads of the toes hold while the foot stands up over them. */
  export const TUCKED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: OPEN, turnY: bounded(15), turnZ: bounded(15) };

  /** The parts of a foot that bear. */
  export type End = "Sole" | "Heel" | "ToePads";

  /** Lengths to the left, up and ahead, and degrees to the left. */
  export interface IGoes extends sized.IShift {
    readonly turn?: number;

    /** Degrees by which the toes are turned to the left besides, about the middle of the own sole. */
    readonly toes?: number;

    /** Degrees by which the ground under the foot rises the way the toes look. Level when absent. */
    readonly slope?: number;
  }

  /** Where a foot stands. */
  export interface IFoothold {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which the body stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;

    /** Such as `leftSole`, `leftHeel` and `leftToePads`. */
    readonly part: string;

    /** How far the foot has gone. It stands where it stood when absent. */
    readonly goes?: IGoes;

    /** What it turns about: the middle of its own sole, or the middle between both feet as a body turns that goes there. */
    readonly about?: "foot" | "body";

    /** What it holds there. What the part gives under a foot that is down when absent. */
    readonly hold?: IAutoMovieDirections;

    /** How long it stays. */
    readonly span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">;
  }
}

/** The frame gone round the point that the foot turns about, and laid on the slope under the foot. */
function turned(gone: IAutoMovieFrameReference, { body, side, end, turn, toes, slope, about }: { readonly body: IAutoMovieMotionBody; readonly side: AutoMovieBodySide; readonly end: foothold.End; readonly about: "foot" | "body" } & Readonly<Record<"turn" | "toes" | "slope", number>>): IAutoMovieFrameReference {
  // The way ahead of a level foot, and the same way up the slope.
  const { x: sine, z: cosine } = roundOf({ z: 1 }, turn + toes);
  const { x: rises, z: level } = roundOf({ z: 1 }, slope);
  /** So many times the way ahead from the middle of the sole to the part. */
  const ahead = (share: number): sized.ILength => (end === "Sole" ? 0 : sized.of({ body, from: `${side}Sole`, to: `${side}${end}` }, end === "Heel" ? -share : share));
  const beside: number = outOf(side) / 2;
  const round = roundOf({ x: beside }, turn);
  const { stance } = limbsOf(body);
  const carried: IAutoMovieFrameReference = about === "foot" ? gone : shifted(gone, { x: stance(beside - round.x), z: stance(round.z) });
  const placed: IAutoMovieFrameReference = shifted(carried, { x: ahead(-sine * level), ...(slope === 0 ? {} : { y: ahead(-rises) }), z: ahead(cosine * level - 1) }, turnedBy("y", -turn - toes));
  return slope === 0 ? placed : shifted(placed, undefined, turnedBy("x", slope));
}

/** What the flesh of a sole gives when the whole of it is down. */
const FLAT: IAutoMovieDirections = { ...foothold.WALKED, turnX: bounded(5) };

/** Heel and toes hold the way of the foot between them, and one of them alone lets it turn a little. */
const END: IAutoMovieDirections = { ...FLAT, turnY: bounded(12), turnZ: bounded(8) };
const HOLDS: Readonly<Record<foothold.End, IAutoMovieDirections>> = {
  Sole: FLAT,

  /** The foot tips over its heel as the toes come up. */
  Heel: { ...END, turnX: OPEN },

  /**
   * The joint of the toes bends by up to 80 degrees, so it takes all of a heel that comes up, in a
   * run too. The pads stay down, and only their flesh gives.
   */
  ToePads: { ...END, turnX: bounded(10) },
};
