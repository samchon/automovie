import type { AutoMovieBodySide, IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { SPREADS } from "./SPREADS";
import { foothold } from "./foothold";
import type { sized } from "./sized";

/**
 * Places of the parts of a body, each counted from where the same part was when it stood: to the
 * left, up and ahead, by metres of the scene or by lengths of the body.
 */
export function standsOn({ body, stood }: standsOn.IStanding) {
  /** Where a frame was, or so far from there. */
  const from = (part: string | undefined, over: sized.IShift | undefined) => (over === undefined ? held(onPart(body, part), stood) : shifted(held(onPart(body, part), stood), over));
  return {
    /** The hips at a place, facing ahead. A second shift is added to it, such as the way of a foot that they are over. */
    hipsAt: ({ x = 0, y = 0, z = 0 }: sized.IShift, over?: sized.IShift): IAutoMovieMotionPlacing => ({ frame: onPart(body), in: from(undefined, over), place: { x, y, z }, facing: 0, spread: SPREADS.hips }),

    /** The chest over a place. Its height follows. */
    chestAt: ({ x = 0, z = 0 }: Omit<sized.IShift, "y">, over?: sized.IShift): IAutoMovieMotionPlacing =>
      ({ frame: onPart(body, "chest"), in: from("chest", over), place: { x, z }, spread: SPREADS.chest }),

    /** The sole of a foot in the air. An axis that is not stated is open. A second shift is added to it, such as the way to a rim that the body hangs under. */
    footRaised: (side: AutoMovieBodySide, place: sized.IShift, over?: sized.IShift): IAutoMovieMotionPlacing => {
      const sole = onPart(body, `${side}Sole`);
      const was = facing(held(sole, stood));
      return { frame: sole, in: over === undefined ? was : shifted(was, over), place, spread: SPREADS.sole };
    },

    /**
     * A part of a foot on the level where it stood. The foot may tilt over its heel, and both ends
     * may turn a little.
     *
     * @param part Such as `leftHeel` and `leftToePads`.
     */
    footing: (part: string, goes: foothold.IGoes, span: foothold.IFoothold["span"]): AutoMovieMotionPassage.ICourse.IContact => foothold({ body, stood, part, goes, span }),
  };
}
export namespace standsOn {
  /** Who stands, and when. */
  export interface IStanding {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which it stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;
  }
}
