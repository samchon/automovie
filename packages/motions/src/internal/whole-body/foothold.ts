import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { OPEN } from "../statement/OPEN";
import { ZERO } from "../statement/ZERO";
import { bounded } from "../statement/bounded";
import { facing } from "../statement/facing";
import { gone } from "../statement/gone";
import { held } from "../statement/held";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { sideOfPart } from "./sideOfPart";
import type { sized } from "./sized";

/**
 * A part of a foot on a level where it is when the foot has gone somewhere and turned there.
 *
 * The way is counted in the axes that the body had as it stood, however the foot itself leans. All
 * parts of a foot go round one point, so its heel and its toes agree about where it stands.
 */
export function foothold(
  { body, stood, part, goes: { x = 0, y = 0, z = 0, turn = 0, toes = 0, slope = 0 } = {}, about = "foot", hold, span }: foothold.IFoothold,
): AutoMovieMotionPassage.ICourse.IContact {
  const site = onPart(body, part);
  const side: AutoMovieBodySide = sideOfPart(part);
  const end = part.slice(side.length) as foothold.End;
  const siteUp: IAutoMovieFrameReference = facing(held(site, stood));
  const placed: IAutoMovieFrameReference = turn !== 0 || toes !== 0 || slope !== 0
    ? carried(siteUp, { body, stood, side, x, y, z, turn, toes, slope, about })
    : x === 0 && y === 0 && z === 0
      ? siteUp
      : gone(siteUp, { x, y, z }, onPart(body), stood);
  return { a: placed, b: site, hold: hold ?? foothold.HOLDS[end], ...span };
}
export namespace foothold {
  /** What a sole holds that is walked over: the heel strikes first and leaves first. */
  export const WALKED: IAutoMovieDirections = {
    x: ZERO,
    y: ZERO,
    z: ZERO,
    turnX: bounded(15),
    turnY: bounded(5),
    turnZ: bounded(5),
  };

  /** What the pads of the toes hold while the foot stands up over them. */
  export const TUCKED: IAutoMovieDirections = {
    x: ZERO,
    y: ZERO,
    z: ZERO,
    turnX: OPEN,
    turnY: bounded(15),
    turnZ: bounded(15),
  };

  /** The parts of a foot that bear. */
  export type End = "Sole" | "Heel" | "ToePads";

  /** Heel and toes hold the way of the foot between them, and one of them alone lets it turn a little. */
  const END: IAutoMovieDirections = {
    x: ZERO,
    y: ZERO,
    z: ZERO,
    turnY: bounded(12),
    turnZ: bounded(8),
  };

  /** What each part holds under a foot that is down. */
  export const HOLDS: Readonly<Record<End, IAutoMovieDirections>> = {
    /** A sole that bears as a whole lies flat. Where the heel comes up, the toe pads alone bear. */
    Sole: { ...END, turnX: ZERO, turnY: bounded(5), turnZ: ZERO },

    /** The foot tips over its heel as the toes come up. */
    Heel: { ...END, turnX: OPEN },

    /**
     * The joint of the toes bends by up to 80 degrees, so it takes all of a heel that comes up, in a
     * run too. The pads stay down, and only their flesh gives.
     */
    ToePads: { ...END, turnX: bounded(10) },
  };

  /** Lengths to the left, up and ahead, and degrees to the left. */
  export interface IGoes extends sized.IShift {
    readonly turn?: number;

    /** Degrees by which the toes are turned to the left besides, about the middle of the own sole. */
    readonly toes?: sized.IShare;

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

/** The frame carried rigidly round the pivot it turns about, and laid on the slope under the foot. */
function carried(
  siteUp: IAutoMovieFrameReference,
  { body, stood, side, x, y, z, turn, toes, slope, about }: {
    readonly body: IAutoMovieMotionBody;
    readonly stood: IAutoMovieInstantReference;
    readonly side: AutoMovieBodySide;
    readonly about: "foot" | "body";
  } & Required<foothold.IGoes>,
): IAutoMovieFrameReference {
  const bodyUp: IAutoMovieFrameReference = held(onPart(body), stood);
  const soleUp: IAutoMovieFrameReference = {
    type: "aligned",
    place: held(onPart(body, `${side}Sole`), stood),
    attitude: bodyUp,
  };
  const pivot: IAutoMovieFrameReference = about === "foot"
    ? soleUp
    : {
        type: "aligned",
        place: {
          type: "between",
          members: [
            { frame: held(onPart(body, "leftSole"), stood), weight: 1 },
            { frame: held(onPart(body, "rightSole"), stood), weight: 1 },
          ],
        },
        attitude: bodyUp,
      };
  const movedPivot: IAutoMovieFrameReference = shifted(
    pivot,
    { x, y, z },
    turn === 0 ? undefined : leaning({ yaw: turn }),
  );
  const carriedSite: IAutoMovieFrameReference = {
    type: "carried",
    frame: siteUp,
    from: pivot,
    to: movedPivot,
  };
  if (toes === 0 && slope === 0) return carriedSite;
  const carriedSole: IAutoMovieFrameReference = about === "foot"
    ? movedPivot
    : { type: "carried", frame: soleUp, from: pivot, to: movedPivot };
  const turnedSole: IAutoMovieFrameReference = toes === 0
    ? carriedSole
    : shifted(carriedSole, undefined, leaning({ yaw: toes }));
  const slopedSole: IAutoMovieFrameReference = slope === 0
    ? turnedSole
    : shifted(turnedSole, undefined, leaning({ pitch: slope }));
  return {
    type: "carried",
    frame: carriedSite,
    from: carriedSole,
    to: slopedSole,
  };
}
